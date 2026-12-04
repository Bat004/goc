/**
 * Outils des blocs de code et des diagrammes (amélioration progressive : sans JavaScript, rien ne change).
 * - Code : bouton bouton copier (le texte du bloc, sans les numéros de ligne, qui sont du CSS).
 * - Diagramme Mermaid : bouton copier (image PNG, styles et polices embarqués) et bouton plein écran
 *   (fenêtre modale <dialog>, en plein écran quand le navigateur le permet ; Échap ou bouton fermer pour sortir).
 */

const status = document.createElement('p');
status.className = 'sr-only';
status.setAttribute('role', 'status');
document.body.append(status);

function announce(message: string): void {
  status.textContent = '';
  setTimeout(() => (status.textContent = message), 50);
}

/** Icônes (traits en currentColor, masquées aux lecteurs d'écran : le bouton porte son nom accessible). */
const ICONS = {
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h8"/>',
  expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  done: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  download: '<path d="M12 4v11m-5-5 5 5 5-5M5 20h14"/>',
  error: '<path d="M12 7v6m0 4h.01"/><circle cx="12" cy="12" r="9"/>',
} as const;
type Icon = keyof typeof ICONS;

function setIcon(button: HTMLButtonElement, icon: Icon): void {
  button.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[icon]}</svg>`;
  button.dataset.icon = icon;
}

function toolButton(icon: Icon, tooltip: string, accessibleName: string, onClick: (button: HTMLButtonElement) => void | Promise<void>): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'figure-tools__button';
  button.setAttribute('aria-label', accessibleName);
  button.dataset.tooltip = tooltip; // infobulle CSS, au survol et au focus clavier
  setIcon(button, icon);
  button.addEventListener('click', () => void onClick(button));
  // WCAG 1.4.13 : Échap masque l'infobulle sans déplacer le pointeur ni le focus.
  button.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !button.closest('dialog')) button.classList.add('is-tooltip-dismissed');
  });
  const reset = () => button.classList.remove('is-tooltip-dismissed');
  button.addEventListener('blur', reset);
  button.addEventListener('mouseleave', reset);
  return button;
}

/** Retour visuel bref (icône), doublé d'une annonce pour les lecteurs d'écran. */
function feedback(button: HTMLButtonElement, icon: Icon, tooltip: string, message: string): void {
  const initial = (button.dataset.initial ??= button.dataset.icon) as Icon;
  const initialTooltip = (button.dataset.initialTooltip ??= button.dataset.tooltip);
  setIcon(button, icon);
  button.dataset.tooltip = tooltip;
  announce(message);
  setTimeout(() => {
    setIcon(button, initial);
    if (initialTooltip) button.dataset.tooltip = initialTooltip;
  }, 2000);
}

function toolbar(figure: HTMLElement, ...buttons: HTMLButtonElement[]): void {
  const tools = document.createElement('div');
  tools.className = 'figure-tools';
  tools.append(...buttons);
  figure.prepend(tools);
  figure.classList.add('has-tools');
}

/* ------------------------------------------------------------------ Code */

document.querySelectorAll<HTMLElement>('figure.code').forEach((figure) => {
  const pre = figure.querySelector(':scope > pre');
  const code = pre?.querySelector('code');
  if (!pre || !code || !navigator.clipboard) return;
  // Le bouton se place dans le bloc sombre (sous l'éventuel titre) : on enveloppe le <pre> pour l'y ancrer.
  const body = document.createElement('div');
  body.className = 'code__body';
  pre.replaceWith(body);
  body.append(pre);
  toolbar(
    body,
    toolButton('copy', 'Copier le code', 'Copier le code', async (button) => {
      try {
        await navigator.clipboard.writeText(code.textContent ?? '');
        feedback(button, 'done', 'Copié !', 'Code copié dans le presse-papiers');
      } catch {
        feedback(button, 'error', 'Échec de la copie', 'Impossible de copier le code');
      }
    }),
  );
});

/* ------------------------------------------------------------------ Diagrammes */

const STYLE_PROPERTIES = [
  'fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-linecap', 'stroke-linejoin',
  'opacity', 'font-family', 'font-size', 'font-weight', 'font-style', 'text-anchor', 'dominant-baseline', 'display', 'visibility',
];

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}

/** Les @font-face du site, polices incluses en data: (une image SVG ne charge aucune ressource externe). */
async function embeddedFonts(): Promise<string> {
  const rules: CSSFontFaceRule[] = [];
  for (const sheet of Array.from(document.styleSheets)) {
    try {
      for (const rule of Array.from(sheet.cssRules)) if (rule instanceof CSSFontFaceRule) rules.push(rule);
    } catch {
      // feuille d'une autre origine : ignorée
    }
  }
  const css = await Promise.all(
    rules.map(async (rule) => {
      const url = /url\(["']?([^"')]+)["']?\)/.exec(rule.style.getPropertyValue('src'))?.[1];
      if (!url) return '';
      try {
        const response = await fetch(new URL(url, rule.parentStyleSheet?.href ?? location.href));
        const data = arrayBufferToBase64(await response.arrayBuffer());
        return rule.cssText.replace(/url\([^)]+\)/, `url(data:font/woff2;base64,${data})`);
      } catch {
        return '';
      }
    }),
  );
  return css.join('\n');
}

/** SVG autonome : styles calculés recopiés en ligne (les règles du site ne suivent pas l'image) et polices embarquées. */
async function standaloneSvg(svg: SVGSVGElement): Promise<{ markup: string; width: number; height: number }> {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const source = [svg, ...Array.from(svg.querySelectorAll<SVGElement>('*'))];
  const target = [clone, ...Array.from(clone.querySelectorAll<SVGElement>('*'))];
  source.forEach((el, i) => {
    const computed = getComputedStyle(el);
    const style = STYLE_PROPERTIES.map((p) => `${p}:${computed.getPropertyValue(p)}`).join(';');
    target[i]?.setAttribute('style', style);
    target[i]?.removeAttribute('class');
  });
  const box = svg.viewBox.baseVal;
  const width = box?.width || svg.getBoundingClientRect().width;
  const height = box?.height || svg.getBoundingClientRect().height;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));
  clone.style.background = '#FFFFFF';
  const fonts = await embeddedFonts();
  if (fonts) {
    const style = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    style.textContent = fonts;
    clone.prepend(style);
  }
  return { markup: new XMLSerializer().serializeToString(clone), width, height };
}

async function svgToPng(svg: SVGSVGElement): Promise<Blob> {
  const { markup, width, height } = await standaloneSvg(svg);
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
  await image.decode();
  const scale = 2; // image nette sur les écrans haute densité et une fois collée dans un document
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width * scale);
  canvas.height = Math.ceil(height * scale);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('canvas indisponible');
  context.fillStyle = '#FFFFFF';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('export PNG impossible'))), 'image/png'));
}

function diagramName(svg: SVGSVGElement): string {
  return svg.querySelector('title')?.textContent?.trim() || 'Diagramme';
}

async function copyDiagram(svg: SVGSVGElement, button: HTMLButtonElement): Promise<void> {
  const png = svgToPng(svg);
  try {
    // La promesse est passée telle quelle : Safari exige d'appeler write() pendant le clic.
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png })]);
    feedback(button, 'done', 'Image copiée !', 'Diagramme copié dans le presse-papiers (image)');
  } catch {
    // Copie d'image refusée ou non prise en charge : on télécharge le PNG à la place.
    try {
      const link = document.createElement('a');
      link.href = URL.createObjectURL(await png);
      link.download = `${svg.id || 'diagramme'}.png`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 1000);
      feedback(button, 'download', 'PNG téléchargé', 'Copie impossible : le diagramme a été téléchargé en PNG');
    } catch {
      feedback(button, 'error', 'Échec de la copie', 'Impossible de copier le diagramme');
    }
  }
}

/** Plein écran : le SVG est déplacé (et non cloné, ses id doivent rester uniques) dans une fenêtre modale. */
function openFullscreen(svg: SVGSVGElement, opener: HTMLButtonElement): void {
  const dialog = document.createElement('dialog');
  dialog.className = 'diagram-dialog';
  dialog.setAttribute('aria-label', diagramName(svg));
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'figure-tools__button diagram-dialog__close';
  close.setAttribute('aria-label', 'Fermer le plein écran');
  close.dataset.tooltip = 'Fermer (Échap)';
  setIcon(close, 'close');
  const stage = document.createElement('div');
  stage.className = 'diagram diagram-dialog__stage'; // .diagram : les règles de style du diagramme s'appliquent
  const placeholder = document.createComment('diagramme en plein écran');
  svg.replaceWith(placeholder);
  stage.append(svg);
  dialog.append(close, stage);
  document.body.append(dialog);

  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
    placeholder.replaceWith(svg);
    dialog.remove();
    opener.focus();
  });
  // Échap quitte d'abord le plein écran du navigateur : on ferme alors aussi la fenêtre.
  dialog.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && dialog.open) dialog.close();
  });

  dialog.showModal();
  close.focus();
  if (document.fullscreenEnabled) void dialog.requestFullscreen?.().catch(() => {});
}

document.querySelectorAll<HTMLElement>('figure.diagram').forEach((figure) => {
  const svg = figure.querySelector<SVGSVGElement>(':scope > svg');
  if (!svg) return;
  const buttons = [
    toolButton('expand', 'Plein écran', 'Afficher le diagramme en plein écran', (button) => openFullscreen(svg, button)),
  ];
  if (navigator.clipboard && 'ClipboardItem' in window) {
    buttons.unshift(toolButton('copy', 'Copier l’image', 'Copier le diagramme (image)', (button) => copyDiagram(svg, button)));
  }
  toolbar(figure, ...buttons);
});

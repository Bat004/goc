/**
 * Easter egg : le Konami Code (↑ ↑ ↓ ↓ ← → ← → B A) active le mode « Gang of Coda », comme dans le calendrier
 * de l'Avent Coda. La feuille gang.css n'est téléchargée qu'à l'activation (<link disabled>) ; le mode est
 * mémorisé d'une page à l'autre. Une boucle synthwave originale, synthétisée en Web Audio (aucun fichier),
 * démarre à l'activation ; un bouton permet de la couper (RGAA 4.10). Échap ou le code à nouveau : retour au site.
 */
const KONAMI = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'];
const STORAGE_KEY = 'goc-gang';
const link = document.getElementById('gang-css') as HTMLLinkElement | null;

const store = {
  get: () => {
    try {
      return localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  },
  set: (on: boolean) => {
    try {
      if (on) localStorage.setItem(STORAGE_KEY, '1');
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* stockage indisponible : le mode ne dure que pour cette page */
    }
  },
};

/* ------------------------------------------------------------------ Musique : synthwave en fa mineur, 100 BPM */
const BPM = 100;
const STEP = 60 / BPM / 4; // double-croche
// Fm – Db – Ab – Eb, une mesure chacun (fondamentales et accords en demi-tons MIDI).
const CHORDS = [
  { root: 41, notes: [65, 68, 72] },
  { root: 37, notes: [65, 68, 73] },
  { root: 44, notes: [63, 68, 72] },
  { root: 39, notes: [63, 67, 70] },
];
// Mélodie originale sur 4 mesures (16 pas par mesure, null = silence).
const LEAD: (number | null)[] = [
  77, null, null, 80, null, null, 84, null, 82, null, 80, null, 77, null, null, null,
  77, null, null, 80, null, null, 85, null, 84, null, 80, null, 77, null, 75, null,
  75, null, null, 80, null, null, 84, null, 87, null, 84, null, 80, null, null, null,
  79, null, 80, null, 82, null, 84, null, 82, null, 79, null, 75, null, null, null,
];
const freq = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

class Synthwave {
  private ctx: AudioContext | undefined;
  private master: GainNode | undefined;
  private noise: AudioBuffer | undefined;
  private timer: number | undefined;
  private step = 0;
  private next = 0;
  playing = false;

  start(): void {
    if (this.playing) return;
    const ctx = (this.ctx ??= new AudioContext());
    void ctx.resume();
    this.master = ctx.createGain();
    this.master.gain.setValueAtTime(0, ctx.currentTime);
    this.master.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 1);
    // Un peu d'écho pour l'ambiance années 80.
    const delay = ctx.createDelay();
    delay.delayTime.value = STEP * 3;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.3;
    delay.connect(feedback).connect(delay);
    this.master.connect(ctx.destination);
    this.master.connect(delay).connect(ctx.destination);
    if (!this.noise) {
      this.noise = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    this.step = 0;
    this.next = ctx.currentTime + 0.05;
    this.playing = true;
    this.timer = window.setInterval(() => this.schedule(), 25);
  }

  stop(): void {
    if (!this.playing || !this.ctx || !this.master) return;
    window.clearInterval(this.timer);
    const master = this.master;
    const now = this.ctx.currentTime;
    master.gain.cancelScheduledValues(now);
    master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.4);
    window.setTimeout(() => master.disconnect(), 500);
    this.playing = false;
  }

  private schedule(): void {
    const ctx = this.ctx!;
    while (this.next < ctx.currentTime + 0.12) {
      this.play(this.step, this.next);
      this.next += STEP;
      this.step = (this.step + 1) % 64;
    }
  }

  private play(step: number, t: number): void {
    const chord = CHORDS[Math.floor(step / 16)]!;
    const beat = step % 16;
    // Basse en croches, octave alternée.
    if (beat % 2 === 0) this.tone('sawtooth', freq(chord.root + (beat % 4 === 2 ? 12 : 0)), t, STEP * 1.8, 0.35, 600);
    // Nappe au début de chaque mesure.
    if (beat === 0) for (const n of chord.notes) this.tone('triangle', freq(n - 12), t, STEP * 16, 0.12, 2000, 0.4);
    const lead = LEAD[step];
    if (lead) this.tone('square', freq(lead), t, STEP * 1.9, 0.09, 2600);
    // Batterie : grosse caisse sur les temps, caisse claire sur 2 et 4, charleston en croches.
    if (beat % 4 === 0) this.kick(t);
    if (beat === 4 || beat === 12) this.hit(t, 0.35, 1200, 0.18);
    if (beat % 2 === 1) this.hit(t, 0.07, 7000, 0.04);
  }

  private tone(type: OscillatorType, f: number, t: number, length: number, volume: number, cutoff: number, attack = 0.01): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = f;
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    osc.connect(filter).connect(gain).connect(this.master!);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  private kick(t: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.15);
    gain.gain.setValueAtTime(0.9, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
    osc.connect(gain).connect(this.master!);
    osc.start(t);
    osc.stop(t + 0.32);
  }

  private hit(t: number, volume: number, cutoff: number, length: number): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = this.noise!;
    filter.type = 'highpass';
    filter.frequency.value = cutoff;
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + length);
    src.connect(filter).connect(gain).connect(this.master!);
    src.start(t);
    src.stop(t + length + 0.02);
  }
}

/* ------------------------------------------------------------------ Mode Gang of Coda */
const music = new Synthwave();
let toolbar: HTMLElement | undefined;
let musicButton: HTMLButtonElement | undefined;

function renderMusicButton(): void {
  if (!musicButton) return;
  musicButton.setAttribute('aria-pressed', String(music.playing));
  musicButton.textContent = music.playing ? '♫ Couper la musique' : '♫ Lancer la musique';
}

function showToolbar(): void {
  if (toolbar) return;
  toolbar = document.createElement('div');
  toolbar.className = 'gang-bar';
  musicButton = document.createElement('button');
  musicButton.type = 'button';
  musicButton.className = 'gang-bar__button';
  musicButton.addEventListener('click', () => {
    if (music.playing) music.stop();
    else music.start();
    renderMusicButton();
  });
  const quit = document.createElement('button');
  quit.type = 'button';
  quit.className = 'gang-bar__button';
  quit.textContent = 'Quitter le mode Gang';
  quit.addEventListener('click', () => setGang(false, { fromCode: false }));
  toolbar.append(musicButton, quit);
  document.body.append(toolbar);
  renderMusicButton();
}

/** Bandeau façon « mission accomplie », annoncé aux lecteurs d'écran. */
function announce(on: boolean): void {
  const old = document.querySelector('.gang-toast');
  old?.remove();
  const toast = document.createElement('div');
  toast.className = 'gang-toast';
  toast.setAttribute('role', 'status');
  toast.innerHTML = on
    ? '<span class="gang-toast__title">Code de triche activé</span><span class="gang-toast__sub">Bienvenue dans le Gang of Coda. Respect +</span>'
    : '<span class="gang-toast__title">Retour au calme</span><span class="gang-toast__sub">Mode Gang of Coda désactivé</span>';
  document.body.append(toast);
  window.setTimeout(() => toast.remove(), 4000);
}

function setGang(on: boolean, options: { fromCode?: boolean } = {}): void {
  if (!link) return;
  link.disabled = !on;
  document.documentElement.classList.toggle('gang', on);
  store.set(on);
  if (on) {
    showToolbar();
    if (options.fromCode) music.start();
  } else {
    music.stop();
    toolbar?.remove();
    toolbar = undefined;
    musicButton = undefined;
  }
  renderMusicButton();
  if (options.fromCode !== undefined) announce(on);
}

const isGang = () => document.documentElement.classList.contains('gang');

if (link) {
  if (store.get()) setGang(true);

  let progress = 0;
  document.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement | null;
    const typing = target?.closest('input, textarea, select, [contenteditable="true"]');
    if (event.key === 'Escape' && isGang() && !typing && !document.querySelector('dialog[open]')) {
      setGang(false, { fromCode: false });
      return;
    }
    if (typing) return;
    const key = event.key.toLowerCase();
    if (key === KONAMI[progress]) {
      progress++;
      if (progress === KONAMI.length) {
        progress = 0;
        if (isGang()) setGang(false, { fromCode: false });
        else setGang(true, { fromCode: true });
      }
    } else {
      progress = key === KONAMI[0] ? 1 : 0;
    }
  });
}

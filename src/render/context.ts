import type { Catalogue, Pattern } from '../content/catalogue.ts';
import type { SiteConfig } from '../content/site.ts';
import type { Mode } from '../config.ts';
import type { ResponsiveImage } from '../images.ts';

export interface Assets {
  css: string;
  fonts: string[];
  /** Feuille du mode Gang of Coda (Konami Code), téléchargée seulement à l'activation. */
  gangCss: string;
  scripts: Record<'code-tabs' | 'code-tools' | 'family-filter' | 'konami' | 'search', string>;
}

/** Tout ce dont un gabarit a besoin, calculé une fois par build. */
export interface RenderContext {
  site: SiteConfig;
  catalogue: Catalogue;
  basePath: string;
  mode: Mode;
  assets: Assets;
  photos: Map<string, ResponsiveImage>;
  url(path?: string): string;
  /** Lien vers une fiche s'il existe une page dans ce build. */
  patternHref(p: Pattern): string | undefined;
  /** Whitepaper PDF généré pendant ce build (chemin relatif et poids affiché). */
  whitePaper?: { path: string; size: string; collector?: { path: string; size: string } } | undefined;
}

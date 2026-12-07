import { resolve } from 'node:path';

export type Mode = 'development' | 'production';

export interface BuildConfig {
  rootDir: string;
  contentDir: string;
  publicDir: string;
  outDir: string;
  cacheDir: string;
  /** Préfixe des URL, ex. "/" ou "/gang-of-coda/" pour GitHub Pages. Toujours encadré de "/". */
  basePath: string;
  mode: Mode;
}

export function normalizeBasePath(raw: string | undefined): string {
  const trimmed = (raw ?? '').trim().replace(/^\/+|\/+$/g, '');
  return trimmed ? `/${trimmed}/` : '/';
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env, rootDir = process.cwd()): BuildConfig {
  return {
    rootDir,
    contentDir: resolve(rootDir, env.CONTENT_DIR ?? 'content'),
    publicDir: resolve(rootDir, 'public'),
    outDir: resolve(rootDir, env.OUT_DIR ?? 'dist'),
    cacheDir: resolve(rootDir, 'node_modules/.cache/goc'),
    basePath: normalizeBasePath(env.BASE_PATH),
    mode: env.NODE_ENV === 'production' ? 'production' : 'development',
  };
}

/** Construit une URL interne en tenant compte du basePath. `path` ne commence pas par "/". */
export function urlFor(basePath: string, path = ''): string {
  return basePath + path.replace(/^\/+/, '');
}

/** Visuel de partage (README et réseaux sociaux), généré par `npm run social-preview`. */
export const SOCIAL_IMAGE = {
  path: 'social-preview.png',
  width: 1280,
  height: 640,
  alt: 'Gang of Coda : les 23 design patterns du Gang of Four expliqués par les étudiant·es de Coda Dijon, avec un aperçu de la fiche Strategy sur mobile.',
} as const;

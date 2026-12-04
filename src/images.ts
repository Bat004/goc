import { mkdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import type { Diagnostics } from './errors.ts';

export interface ResponsiveImage {
  /** Chemins relatifs à la racine du site, sans basePath. */
  avif: { path: string; width: number }[];
  webp: { path: string; width: number }[];
  width: number;
  height: number;
}

const WIDTHS = [240, 480];
const RATIO = 5 / 4; // portrait 4:5 de la maquette
/** Au-delà, la photo source alourdit le dépôt pour rien : le site n'en affiche que du 480 px. */
export const MAX_PHOTO_BYTES = 300 * 1024;

/** Photos des auteur·rices : recadrées en 4:5, redimensionnées, converties en AVIF et WebP (GOC-29). */
export async function optimizePhoto(
  sourceFile: string,
  outDir: string,
  name: string,
  diag: Diagnostics,
): Promise<ResponsiveImage | undefined> {
  try {
    const { size } = await stat(sourceFile);
    if (size > MAX_PHOTO_BYTES) {
      diag.warn(`photo de ${Math.round(size / 1024)} Ko : réduisez-la à 600 px de large (moins de ${MAX_PHOTO_BYTES / 1024} Ko)`, sourceFile);
    }
  } catch {
    diag.warn(`photo introuvable, image par défaut utilisée`, sourceFile);
    return undefined;
  }
  const dir = join(outDir, 'images', 'auteurs');
  await mkdir(dir, { recursive: true });
  const avif: ResponsiveImage['avif'] = [];
  const webp: ResponsiveImage['webp'] = [];
  try {
    for (const width of WIDTHS) {
      const height = Math.round(width * RATIO);
      const pipeline = sharp(sourceFile).rotate().resize(width, height, { fit: 'cover', position: 'attention', withoutEnlargement: false });
      await pipeline.clone().avif({ quality: 50, effort: 4 }).toFile(join(dir, `${name}-${width}.avif`));
      await pipeline.clone().webp({ quality: 72 }).toFile(join(dir, `${name}-${width}.webp`));
      avif.push({ path: `images/auteurs/${name}-${width}.avif`, width });
      webp.push({ path: `images/auteurs/${name}-${width}.webp`, width });
    }
  } catch (e) {
    diag.error(`photo illisible : ${(e as Error).message}`, sourceFile);
    return undefined;
  }
  return { avif, webp, width: WIDTHS[0] ?? 240, height: Math.round((WIDTHS[0] ?? 240) * RATIO) };
}

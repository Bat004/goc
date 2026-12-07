/**
 * Sert le site construit (dist/) en local, sans reconstruire : utilisé par la CI pour la mesure GreenIT-Analysis.
 * Usage : npm run build && npm run serve   (PORT=4322 par défaut)
 */
import { loadConfig } from '../src/config.ts';
import { createStaticServer } from '../src/server.ts';

const config = loadConfig();
const port = Number(process.env.PORT ?? 4322);
createStaticServer(config.outDir, config.basePath).listen(port, () => console.log(`→ http://localhost:${port}${config.basePath}  (${config.outDir})`));

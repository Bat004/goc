# Gang of Coda (GoC_)

[![CI](https://github.com/Coda-Dijon/goc/actions/workflows/ci.yml/badge.svg)](https://github.com/Coda-Dijon/goc/actions/workflows/ci.yml)
[![Déploiement](https://github.com/Coda-Dijon/goc/actions/workflows/deploy.yml/badge.svg)](https://github.com/Coda-Dijon/goc/actions/workflows/deploy.yml)
[![Made with Claude](https://img.shields.io/badge/Made%20with-Claude-D97757?logo=claude&logoColor=white)](https://claude.com/claude-code)

![Gang of Coda : les 22 design patterns du Gang of Four expliqués par les étudiant·es de Coda Dijon, avec un aperçu de la fiche Strategy sur mobile](public/social-preview.png)

Base de connaissances sur les 22 design patterns du Gang of Four, écrite en Markdown par les étudiant·es de Coda Dijon, et générée en **site 100 % statique** par un générateur maison en **TypeScript 7**.

```bash
nvm use                      # Node 24 (exécute le TypeScript nativement)
npm ci
npx playwright install chromium-headless-shell   # rendu Mermaid au build et audit
npm run dev                  # http://localhost:4321 : brouillons visibles, rechargement automatique
```

| Commande | Rôle |
|---|---|
| `npm run build` | génère le site de production dans `dist/` (fiches publiées seulement), avec le whitepaper PDF. Code de sortie ≠ 0 à la moindre erreur |
| `npm run build:dev` | idem avec les brouillons |
| `npm run dev` | serveur local, reconstruit à chaque modification de `content/` ou `public/` |
| `npm run typecheck` | vérification des types avec `tsc` 7 |
| `npm test` | tests unitaires et d'intégration (`node:test`) |
| `npm run check-links` | liens et ancres internes (bloquant), `-- --external` pour les liens externes |
| `npm run audit` | accessibilité : axe-core (WCAG 2.2 AA) sur chaque page du site construit |
| `npm run serve` | sert `dist/` sans reconstruire (port 4322) : utilisé en CI pour la mesure EcoIndex |
| `npm run new-pattern <id>` | nouvelle fiche à partir du modèle |
| `npm run social-preview` | régénère `public/social-preview.png` (1280×640, README et balises Open Graph / Twitter) à partir du site construit : lancer `npm run build` avant |

Variables : `BASE_PATH=/depot/` (site servi dans un sous-dossier, ex. GitHub Pages), `OUT_DIR`, `CONTENT_DIR`, `PORT`.

**Whitepaper PDF** : chaque build imprime aussi toutes les fiches du build dans `dist/gang-of-coda-whitepaper-design-patterns.pdf` (couverture, sommaire cliquable, liens internes entre fiches, signets, PDF balisé), proposé en téléchargement dans le pied de page et sur l'accueil. Gabarit : `src/render/pages/white-paper.ts`, impression par Chromium : `src/pdf.ts`.

**EcoIndex** : la CI mesure la page d’accueil (`.github/greenit-urls.yaml`, d’autres pages peuvent y être ajoutées) avec [GreenIT-Analysis](https://github.com/ythirion/greenit-analysis-action) et échoue sous 70/100 ; le rapport HTML est joint au run en artefact `greenit-report`.

Pour écrire une fiche : voir [CONTRIBUTING.md](CONTRIBUTING.md).

## Architecture

```
content/                 contenu : fiches Markdown + YAML (seule partie que les rédacteur·rices modifient)
  patterns/<id>.md       une fiche = un fichier ; _template.md = modèle
  authors.yaml           référentiel des auteur·rices ; site.yaml = réglages éditoriaux
src/
  content/               lecture, front matter, schéma zod, catalogue (unicité, liens, ordre, brouillons)
  markdown/              unified : [[liens]], encadrés, sections + sommaire, Shiki, onglets, Mermaid
  render/                gabarits HTML (tag html`` qui échappe par défaut) et pages
  client/                3 petits scripts d'amélioration progressive, compilés par tsc 7
  styles/site.css        une seule feuille de styles
  build.ts  dev.ts  server.ts  images.ts  pdf.ts  minify.ts  new-pattern.ts
scripts/                 check-links, audit (axe), serve, social-preview
test/                    tests node:test
```

Le build valide **tout** le contenu avant d'écrire quoi que ce soit, puis affiche toutes les erreurs d'un coup, chacune avec `fichier:ligne`.

## Crédits

Classification issue de *Design Patterns* (Gamma, Helm, Johnson, Vlissides, 1994).

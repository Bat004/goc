# Contribuer à Gang of Coda

Chaque fiche est un fichier Markdown dans `content/patterns/`. Pas besoin de toucher au code du générateur pour écrire.

## Licence de vos contributions

En proposant une pull request, vous acceptez que votre contribution soit diffusée sous licence :
- **CC BY-SA 4.0** pour le contenu (`content/`) : vous restez auteur·rice et votre nom est cité sur la fiche ;
- **MIT** pour le code.

Écrivez vos propres textes et exemples. Ne copiez pas refactoring.guru ni le livre du Gang of Four : reformulez et citez vos sources (champ `source`). Voir [LICENSE](LICENSE) et [LICENSE-CONTENT](LICENSE-CONTENT).

## Le parcours : branche → pull request → relecture

1. **Créer une branche** depuis `main` : `git switch -c fiche/observer`
2. **Créer ou reprendre la fiche**
   - nouvelle fiche : `npm run new-pattern observer` (copie le modèle commenté `content/patterns/_template.md`) ;
   - fiche existante en brouillon : ouvrez `content/patterns/observer.md`.
3. **S'ajouter comme auteur·rice** dans `content/authors.yaml` (photo facultative dans `content/authors/photos/`, en JPEG de 600 px de large, moins de 300 Ko), puis citer son `id` dans le champ `authors` de la fiche.
4. **Prévisualiser** avec `npm run dev` : http://localhost:4321, rechargement automatique, brouillons visibles.
5. **Publier** : passez `status: draft` à `status: published`.
6. **Vérifier** : `npm test && npm run build && npm run check-links && npm run audit`.
7. **Ouvrir une pull request** : le modèle de PR contient la checklist. La CI rejoue toutes les vérifications.
8. **Relecture** par une autre personne de la promo, puis merge : le site est redéployé automatiquement.

## Écrire une fiche

### Front matter

Tout est décrit dans le modèle `_template.md`. Le build refuse une fiche dans ces cas, en citant le fichier et la ligne :
- un champ obligatoire manque ;
- `family` ou `scope` a une valeur inconnue ;
- `number` ou `symbol` est déjà pris ;
- un auteur ou un pattern lié n'existe pas.

### Syntaxe Markdown

| Besoin | Syntaxe |
|---|---|
| Section numérotée (et sommaire) | `## Titre` |
| Lien vers une autre fiche | `[[Strategy]]` ou `[[Strategy\|texte du lien]]` |
| Encadré | `:::analogie` … `:::` (aussi `attention`, `a-retenir`, `avantages`, `limites`) |
| Onglets de code | blocs consécutifs avec le même `group="exemple"` |
| Titre de bloc et lignes surlignées | ```` ```ts title="Panier.ts" {3-5} ```` |
| Diagramme UML | bloc ```` ```mermaid ```` avec `classDiagram`, `accTitle:` et `accDescr:` |
| Note invisible | `<!-- … -->` (retirée du site) |

Le HTML brut est affiché tel quel (échappé) : utilisez la syntaxe Markdown.

### Accessibilité et sobriété : ce que l'on attend de vous

- **Diagrammes** : `accTitle` (titre court) et `accDescr` (une phrase qui décrit le diagramme) sont lus par les lecteurs d'écran. Le build affiche un avertissement s'ils manquent.
- **Images** : texte alternatif qui dit ce que l'image apporte, `![]()` vide seulement si elle est décorative.
- **Liens** : un texte explicite (« la fiche Observer », pas « ici »).
- **Code** : exemples courts et testés, de préférence le même exemple dans chaque langage.
- **Poids** : pas de capture d'écran de code ni de GIF ; préférez un diagramme Mermaid (rendu en SVG au build).

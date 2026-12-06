---
id: interpreter
number: 23
symbol: In
name: Interpreter
name_fr: Interpréteur
aliases: []
family: behavioral
scope: [object]
intent: "Représenter une grammaire par des objets et interpréter les expressions de cette grammaire."
authors: [baptiste-billard]
updated: 2026-12-06
status: published
related:
  - { id: composite, relation: "représenter une expression sous forme d'arbre" }
  - { id: visitor, relation: "ajouter des opérations sur un arbre d'expressions" }
source: https://sourcemaking.com/design_patterns/interpreter
---

## Problème

Le BDE demande aux étudiants quels hot-dogs ils souhaitent pour un événement. Il veut repérer les réponses qui demandent un hot-dog double, végétarien et avec sauce. Si les critères restent fixes, quelques conditions suffisent ; mais si le BDE veut proposer souvent différentes combinaisons, la logique écrite directement pour chaque combinaison devient vite répétitive.

## Solution

Interpreter permet de représenter chaque critère comme une règle séparée, puis de les assembler. Ici, une règle vérifie « double », une autre « végétarien », une autre « avec sauce », et un opérateur « ET » les combine. Le programme évalue ensuite la règle complète pour chaque réponse au sondage.

Les objets du code représentent donc vraiment les morceaux de la règle. Le programme assemble les critères en une structure, puis l'évalue pour chaque réponse. Cet exemple construit la règle dans le programme ; il ne transforme pas automatiquement une phrase saisie par l'utilisateur en objets.

:::analogie
C'est comme un bon de commande composé de cases : chaque case exprime un choix, et le système vérifie ensuite si une réponse coche toutes les cases demandées.
:::


## Structure

```mermaid
classDiagram
  accTitle: Structure du pattern Interpreter
  accDescr: Le BDE compose une règle à partir de choix de hot-dog et d'un opérateur ET, puis l'évalue pour chaque réponse.
  class BDE
  class Regle {
    <<interface>>
    +verifier(reponse) boolean
  }
  class Choix {
    -nom: string
    +verifier(reponse) boolean
  }
  class Et {
    -gauche: Regle
    -droite: Regle
    +verifier(reponse) boolean
  }
  BDE --> Regle : construit et évalue
  Regle <|.. Choix
  Regle <|.. Et
  Et o--> Regle : gauche et droite
```

## Code

Pour le sondage du BDE, on cherche les réponses qui demandent un hot-dog double, végétarien et avec sauce. Le contexte contient les choix d'une réponse ; chaque `Choix` vérifie un choix, et `Et` assemble les critères. La règle complète est : `double ET végétarien ET avec sauce`.

```ts group="exemple" title="SondageBDE.ts — TypeScript"
type Reponse = Record<string, boolean>;
interface Regle { verifier(r: Reponse): boolean; }
class Choix implements Regle {
  constructor(private nom: string) {}
  verifier(r: Reponse) { return r[this.nom] ?? false; }
}
class Et implements Regle {
  constructor(private a: Regle, private b: Regle) {}
  verifier(r: Reponse) { return this.a.verifier(r) && this.b.verifier(r); }
}
const regle = new Et(new Et(new Choix("double"), new Choix("vegetarien")), new Choix("avecSauce"));
regle.verifier({ double: true, vegetarien: true, avecSauce: true });
```

```java group="exemple" title="SondageBDE.java — Java"
import java.util.Map;

interface Regle { boolean verifier(Map<String, Boolean> r); }
record Choix(String nom) implements Regle {
    public boolean verifier(Map<String, Boolean> r) { return r.getOrDefault(nom, false); }
}
record Et(Regle a, Regle b) implements Regle {
    public boolean verifier(Map<String, Boolean> r) { return a.verifier(r) && b.verifier(r); }
}
class Exemple {
    public static void main(String[] args) {
        Regle regle = new Et(new Et(new Choix("double"), new Choix("vegetarien")), new Choix("avecSauce"));
        regle.verifier(Map.of("double", true, "vegetarien", true, "avecSauce", true));
    }
}
```

```cs group="exemple" title="SondageBDE.cs — C#"
using System.Collections.Generic;
interface IRegle { bool Verifier(IReadOnlyDictionary<string, bool> r); }
record Choix(string Nom) : IRegle {
    public bool Verifier(IReadOnlyDictionary<string, bool> r) => r.TryGetValue(Nom, out var v) && v;
}
record Et(IRegle A, IRegle B) : IRegle {
    public bool Verifier(IReadOnlyDictionary<string, bool> r) => A.Verifier(r) && B.Verifier(r);
}
class Program {
    static void Main() {
        IRegle regle = new Et(new Et(new Choix("double"), new Choix("vegetarien")), new Choix("avecSauce"));
        regle.Verifier(new Dictionary<string, bool> { ["double"] = true, ["vegetarien"] = true, ["avecSauce"] = true });
    }
}
```

```python group="exemple" title="sondage_bde.py — Python"
from typing import Protocol
class Regle(Protocol):
    def verifier(self, r: dict[str, bool]) -> bool: ...
class Choix:
    def __init__(self, nom: str): self.nom = nom
    def verifier(self, r: dict[str, bool]) -> bool: return r.get(self.nom, False)
class Et:
    def __init__(self, a: Regle, b: Regle): self.a, self.b = a, b
    def verifier(self, r: dict[str, bool]) -> bool: return self.a.verifier(r) and self.b.verifier(r)
regle = Et(Et(Choix("double"), Choix("vegetarien")), Choix("avecSauce"))
regle.verifier({"double": True, "vegetarien": True, "avecSauce": True})
```

## Quand l'utiliser

- Plusieurs combinaisons de critères doivent être créées et évaluées, comme des réponses personnalisées à un sondage.
- Les mêmes critères peuvent être réutilisés dans des règles différentes : par exemple, le BDE peut chercher les réponses « double ET végétarien » puis « végétarien ET avec sauce ».
- Les règles restent assez simples pour être comprises et assemblées sans créer un langage compliqué.

:::a-retenir
Interpreter ne permet pas automatiquement de taper une règle en français dans une zone de texte. Dans cet exemple, le programme compose les objets-règles ; lire et transformer une phrase saisie nécessiterait un mécanisme supplémentaire.
:::

## Avantages et limites

:::avantages
- Les critères sont représentés séparément et peuvent être assemblés de plusieurs façons.
- Une règle déjà créée peut être réutilisée dans une autre combinaison.
- Le programme peut évaluer chaque réponse avec la même structure, même si la combinaison de critères change.
:::

:::limites
- Pour un sondage avec une seule combinaison fixe, un simple test conditionnel est plus direct ; Interpreter ajouterait du code inutile.
- Ajouter beaucoup de types de critères ou d'opérateurs peut multiplier les objets et rendre l'ensemble difficile à comprendre.
- Pour permettre aux organisateurs d'écrire librement des règles complexes, il faudrait aussi analyser ces règles ; un moteur spécialisé peut alors être préférable.
:::


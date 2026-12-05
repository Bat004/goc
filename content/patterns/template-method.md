---
id: template-method
number: 22
symbol: Tm
name: Template Method
name_fr: Patron de méthode
aliases: []
family: behavioral
scope: [class]
intent: "Fixer le squelette d'un algorithme et laisser les sous-classes redéfinir certaines étapes."
intent_highlight: squelette d'un algorithme
authors: [thomas-lombardot]
updated: 2026-12-03
status: published
related:
  - { id: strategy, relation: "par composition" }
  - { id: builder, relation: "pour une étape complexe" }
  - { id: chain-of-responsibility, relation: "pour des étapes modulables" }
source: https://refactoring.guru/fr/design-patterns/template-method
---

## Problème

Imaginez une pizzeria qui propose 20 pizzas différentes (Reine, 4 Fromages, etc.). Pour préparer n'importe quelle pizza, le cuisinier suit toujours les mêmes étapes : étaler la pâte, ajouter la garniture, cuire au four pendant 10 minutes, puis couper et mettre en boîte.

À chaque commande, le cuisinier doit consulter la fiche de la pizza et vérifier que chaque étape est bien réalisée, tout en cherchant les bons ingrédients parmi toutes les fiches. Cela pose deux problèmes :

- **Trop de répétitions :** il y a 20 fiches avec les mêmes étapes (pâte, cuisson, mise en boîte). Si la pizzeria change de four et que la cuisson passe à 8 minutes, il faut corriger les 20 fiches une par une, au risque d'en oublier.
- **Risque d'erreurs :** si le cuisinier ajoute une nouvelle pizza et oublie d'écrire l'étape du four, le client reçoit de la pâte crue.

## Solution

Plutôt que de tout réécrire dans chaque fiche, on centralise le déroulement dans une grande fiche modèle qui réunit les étapes fixes (pâte, cuisson, mise en boîte) dans le bon ordre et laisse un trou pour la garniture : la *Pizza Reine* complète l'étape 2 avec sauce tomate, jambon et champignons, tandis que la *4 Fromages* y met crème, mozzarella, chèvre, bleu et emmental.

:::a-retenir
La *Template Method* est une **recette à trous** : l'ordre des étapes est fixé une fois pour toutes dans la classe mère, et les sous-classes remplissent uniquement la partie qui change selon le cas.
:::

## Structure

```mermaid
classDiagram
  accTitle: Structure du pattern Template Method
  accDescr: Pizza est une classe abstraite qui définit la méthode preparer et déclare la méthode abstraite ajouterGarniture implémentée par PizzaReine et PizzaQuatreFromages.
  class Pizza {
    <<abstract>>
    +preparer()
    #ajouterGarniture()*
  }
  class PizzaReine {
    #ajouterGarniture()
  }
  class PizzaQuatreFromages {
    #ajouterGarniture()
  }
  Pizza <|-- PizzaReine
  Pizza <|-- PizzaQuatreFromages
```

La classe mère verrouille la méthode `preparer()` et délègue uniquement l'étape variable `ajouterGarniture()` aux sous-classes.

## Code

```ts group="pizza" title="Pizzeria.ts" {2-7}
abstract class Pizza {
  preparer() {
    this.etalerPate();
    this.ajouterGarniture();
    this.cuire();
    this.mettreEnBoite();
  }
  private etalerPate() { console.log("1. Étaler la pâte"); }
  private cuire() { console.log("3. Cuire 10 minutes au four"); }
  private mettreEnBoite() { console.log("4. Couper et mettre en boîte"); }
  protected abstract ajouterGarniture(): void;
}

class PizzaReine extends Pizza {
  protected ajouterGarniture() { console.log("2. Sauce tomate, jambon, champignons"); }
}
```

```java group="pizza" title="Pizzeria.java" {2-7}
abstract class Pizza {
  public final void preparer() {
    etalerPate();
    ajouterGarniture();
    cuire();
    mettreEnBoite();
  }
  private void etalerPate() { System.out.println("1. Étaler la pâte"); }
  private void cuire() { System.out.println("3. Cuire 10 minutes au four"); }
  private void mettreEnBoite() { System.out.println("4. Couper et mettre en boîte"); }
  protected abstract void ajouterGarniture();
}

class PizzaReine extends Pizza {
  @Override protected void ajouterGarniture() { System.out.println("2. Sauce tomate, jambon, champignons"); }
}
```

```cs group="pizza" title="Pizzeria.cs" {2-7}
abstract class Pizza {
  public void Preparer() {
    EtalerPate();
    AjouterGarniture();
    Cuire();
    MettreEnBoite();
  }
  private void EtalerPate() => Console.WriteLine("1. Étaler la pâte");
  private void Cuire() => Console.WriteLine("3. Cuire 10 minutes au four");
  private void MettreEnBoite() => Console.WriteLine("4. Couper et mettre en boîte");
  protected abstract void AjouterGarniture();
}

class PizzaReine : Pizza {
  protected override void AjouterGarniture() => Console.WriteLine("2. Sauce tomate, jambon, champignons");
}
```

```python group="pizza" title="pizzeria.py" {4-8}
from abc import ABC, abstractmethod

class Pizza(ABC):
    def preparer(self):
        self._etaler_pate()
        self.ajouter_garniture()
        self._cuire()
        self._mettre_en_boite()

    def _etaler_pate(self): print("1. Étaler la pâte")
    def _cuire(self): print("3. Cuire 10 minutes au four")
    def _mettre_en_boite(self): print("4. Couper et mettre en boîte")

    @abstractmethod
    def ajouter_garniture(self): ...

class PizzaReine(Pizza):
    def ajouter_garniture(self): print("2. Sauce tomate, jambon, champignons")
```

## Quand l'utiliser

- Plusieurs variantes partagent le même enchaînement d'étapes et ne diffèrent que sur certaines opérations précises.
- Vous voulez factoriser les étapes communes à un seul endroit pour éviter la duplication et les oublis lors d'une mise à jour.
- Vous souhaitez garder le contrôle sur l'ordre d'exécution tout en laissant les sous-classes personnaliser des points précis.

## Exercice

Imaginez une machine à boissons qui propose du thé et du café. Dans les deux cas, la recette suit toujours le même ordre : faire chauffer l'eau, infuser (sachet de thé ou café moulu), verser dans la tasse, puis ajouter un petit plus (citron pour le thé, lait et sucre pour le café).

En vous inspirant du modèle de la pizza, créez une fiche modèle Boisson avec une méthode `preparer()`, puis deux sous-classes The et Cafe qui ne remplissent que les deux étapes qui changent.

**Solution (ne regardez pas avant d'avoir essayé !) :**

```java title="CorrectionBoisson.java"
abstract class Boisson {
  public final void preparer() {
    chaufferEau();
    infuser();
    verser();
    ajouterSupplement();
  }
  private void chaufferEau() { System.out.println("1. Chauffer l'eau"); }
  private void verser() { System.out.println("3. Verser dans la tasse"); }
  protected abstract void infuser();
  protected abstract void ajouterSupplement();
}

class The extends Boisson {
  protected void infuser() { System.out.println("2. Infuser le thé"); }
  protected void ajouterSupplement() { System.out.println("4. Ajouter du citron"); }
}

class Cafe extends Boisson {
  protected void infuser() { System.out.println("2. Passer le café"); }
  protected void ajouterSupplement() { System.out.println("4. Ajouter lait et sucre"); }
}
```

## Avantages et limites

:::avantages
- **Zéro répétition et maintenance rapide :** les étapes communes sont écrites à un seul endroit ; changer le temps de cuisson sur la fiche modèle met à jour toutes les pizzas d'un coup.
- **Moins d'erreurs :** le déroulement est sécurisé, personne ne peut oublier une étape obligatoire comme la cuisson.
- **Ajout très simple :** créer une nouvelle pizza demande juste de préciser sa garniture au lieu de réécrire une fiche entière (on peut même combiner cette étape avec [[Builder]] si la garniture devient complexe).
:::

:::limites
- **Cadre rigide :** impossible de modifier l'ordre des étapes pour un cas particulier (pour des étapes plus modulables, on se tournera plutôt vers [[Chain of Responsibility|Chaîne de responsabilité]], ou vers [[Strategy]] pour varier tout l'algorithme par composition).
- **Couplage par héritage :** chaque nouvelle variante nécessite une sous-classe.
:::

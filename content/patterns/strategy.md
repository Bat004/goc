---
id: strategy
number: 20
symbol: Sg
name: Strategy
name_fr: Stratégie
aliases: [Policy]
family: behavioral
scope: [object]
intent: "Définir une famille d'algorithmes, placer chacun dans sa propre classe et les rendre interchangeables."
intent_highlight: interchangeables
authors: [luisa-hub12]
updated: 2026-11-30
status: published
related:
  - { id: state, relation: "même structure, autre intention" }
  - { id: template-method, relation: "par héritage" }
  - { id: command }
  - { id: decorator }
source: https://refactoring.guru/fr/design-patterns/strategy
---

## Le pattern Stratégie (Strategy Pattern)

Il fait parti de la famille des patterns comportementaux.

> **Le pattern Stratégie est une méthode d'organisation du code qui permet d'isoler différents algorithmes dans des modules indépendants, évitant ainsi d'avoir une classe principale gigantesque et difficile à maintenir.**

---

## Le problème

Imaginez une application de GPS (type Google Maps). Au début, elle ne calcule que des trajets en voiture. Tout va bien. Mais avec le succès, vous ajoutez les trajets à pied, puis en transports en commun, puis à vélo.

Si vous mettez tout ce code au même endroit (dans un seul gros fichier principal), cela devient un cauchemar :

| Problème | Impact sur le code |
| :--- | :--- |
| **C'est fragile** | Corriger un bug sur les trajets à vélo risque de casser les trajets en voiture. |
| **C'est illisible** | Le fichier devient gigantesque et rempli de conditions (*"Si voiture alors faire ça, sinon si vélo alors faire ça..."*). |
| **C'est bloquant en équipe** | Si trois développeurs travaillent en même temps sur le même fichier géant, ils vont constamment écraser le travail des autres. |

> **Le constat :** On se retrouve avec des fichiers de `1 000 lignes ou plus`, rigides, risqués à modifier et difficiles à comprendre.

---

## Solution

Plutôt que d'avoir un seul fichier qui sait tout faire, on décentralise le code en petits modules indépendants appelés **Stratégies**.

| Élément | Rôle dans l'architecture |
| :--- | :--- |
| **Les Stratégies** | Ce sont des modules séparés, chacun spécialisé dans une seule tâche (un module *"Voiture"*, un module *"Vélo"*, un module *"Piéton"*). |
| **La prise universelle (l'Interface)** | Tous ces modules utilisent exactement la même *"prise"* pour se brancher à l'application principale. Quand l'utilisateur clique sur l'icône *"Vélo"*, l'application débranche le module *"Voiture"* et branche le module *"Vélo"* à la place. |

Si demain vous voulez ajouter le mode trottinette, vous n'avez pas besoin de toucher au code du `NavigateurGPS`. Vous créez juste une nouvelle classe `StrategieTrottinette`, et vous la passez à :

```ts group="gps-ajout"
monGPS.definirStrategie(new StrategieTrottinette());
```

```java group="gps-ajout"
monGPS.definirStrategie(new StrategieTrottinette());
```

```cs group="gps-ajout"
monGPS.DefinirStrategie(new StrategieTrottinette());
```

```python group="gps-ajout"
mon_gps.definir_strategie(StrategieTrottinette())
```

Le reste du programme continue de fonctionner sans aucun risque de régression.

---

## Structure

```mermaid
classDiagram
  accTitle: Structure du pattern Strategy appliqué au NavigateurGPS
  accDescr: NavigateurGPS contient une StrategieItineraire. StrategieItineraire est une interface avec la méthode calculerTrajet, implémentée par StrategieVoiture, StrategieVelo et StrategieTrottinette.
  class NavigateurGPS {
    -strategieActuelle: StrategieItineraire
    +definirStrategie(strategie) void
    +afficherTrajet(depart, arrivee) void
  }
  class StrategieItineraire {
    <<interface>>
    +calculerTrajet(depart, arrivee) void
  }
  NavigateurGPS o--> StrategieItineraire
  StrategieItineraire <|.. StrategieVoiture
  StrategieItineraire <|.. StrategieVelo
  StrategieItineraire <|.. StrategieTrottinette
```

Le `NavigateurGPS` (contexte) dépend de l'interface `StrategieItineraire`, jamais des classes concrètes (`StrategieVoiture`, `StrategieVelo`, `StrategieTrottinette`).

---

## Pourquoi c'est génial (et quand l'éviter) ?


| Les avantages | Les limites |
| :--- | :--- |
| **Facile à faire évoluer :** Pour ajouter les trajets en trottinette, on crée juste un nouveau module sans toucher au reste de l'application. | **Trop lourd pour les petits projets :** S'il n'y a que 2 options simples qui ne changent jamais, créer plein de fichiers séparés complique le code pour rien. |
| **Changement en direct :** L'utilisateur peut passer de *"Voiture"* à *"Piéton"* en un clic pendant que l'application tourne. | **Parfois dépassé :** Les langages informatiques modernes permettent souvent de faire la même chose plus simplement, sans créer autant de structure. |
| **Travail d'équipe fluide :** Chaque développeur travaille dans son propre fichier sans gêner ses collègues. | **Duplication :** Si tous les modules ont une action qui fait exactement la même chose, on est obligé de dupliquer cette logique dans chacun d'eux. |

> **Trop lourd pour les petits projets :** Si vous modélisez une gomme dont la seule caractéristique est d'effacer, créer une interface et une classe dédiée serait exagéré et inutile.

---

## Faut-il encore l'utiliser aujourd'hui ? (Les alternatives)

Le pattern Stratégie a été conçu à une époque où les langages orientés objet manquaient de souplesse. Aujourd'hui, deux alternatives permettent souvent d'obtenir le même résultat avec moins de code :

* **Passer une fonction anonyme :** Dans les langages modernes (JavaScript, Python, Java 8+, C#), inutile de créer une interface et plusieurs classes si votre stratégie tient en une seule fonction. On passe directement le comportement en paramètre :
  ```ts group="gps-lambda"
  monGPS.definirStrategie(() => console.log("Je vais en trottinette !"));
  ```

  ```java group="gps-lambda"
  monGPS.definirStrategie(() -> System.out.println("Je vais en trottinette !"));
  ```

  ```cs group="gps-lambda"
  monGPS.DefinirStrategie(() => Console.WriteLine("Je vais en trottinette !"));
  ```

  ```python group="gps-lambda"
  mon_gps.definir_strategie(lambda: print("Je vais en trottinette !"))
  ```
* **Le pattern Template Method (Patron de méthode) :** Si vos différents algorithmes partagent exactement la même structure globale et ne diffèrent que sur une ou deux étapes précises, le pattern Stratégie est superflu. On utilise alors **l'héritage** pour définir le squelette de l'algorithme dans une classe mère et ne redéfinir que les étapes variables dans les classes filles.

---

## Combiner le pattern Stratégie avec d'autres patterns

Dans un projet réel, le pattern Stratégie fonctionne rarement seul. Il s'associe très bien avec d'autres patterns du GoF, à une exception près.

* **Les bonnes associations de patterns :**
  * **Fabrique (Factory) :** C'est le duo le plus courant. Quand l'utilisateur choisit *"PayPal"* dans un menu déroulant (un simple texte), la Fabrique se charge d'instancier le bon objet `PaiementPayPal` pour le fournir à la Stratégie.
  * **Poids-Mouche (Flyweight) :** Si une stratégie ne stocke aucune donnée propre (elle ne fait qu'exécuter un calcul), inutile d'en créer une nouvelle instance à chaque clic. On partage un exemplaire unique entre des milliers d'objets pour économiser la mémoire.
* **Le piège à éviter (le pattern État / State) :** Techniquement, aucun pattern n'est incompatible avec la Stratégie. En revanche, évitez à tout prix de superposer **Stratégie** et **État** sur une même fonctionnalité. Leur structure de code (une interface et des classes concrètes) est quasi identique : les mélanger au même endroit rendrait l'architecture illisible.

---

## Le pattern Stratégie selon les langages

La manière d'implémenter ce pattern dépend directement de l'approche du langage utilisé :

| Paradigme | Langages concernés | Implémentation |
| :--- | :--- | :--- |
| **Orienté Objet** | `Java`, `C#`, `C++`, `PHP`, `TypeScript`, `Kotlin`, `Swift` | **Implémentation classique :** Le langage possède des interfaces et des classes, le pattern s'applique tel quel avec une interface commune et des modules dédiés. |
| **Procédural** | `C` | **Pointeurs de fonctions :** Sans classes ni interfaces, on stocke directement l'adresse mémoire de la fonction à appeler dans une structure. |
| **Fonctionnel** | `Haskell`, `Elixir`, `JavaScript`, `Python` | **Fonctions d'ordre supérieur :** Les fonctions sont des valeurs comme les autres. L'idée du pattern reste intacte, mais on passe directement une fonction dans une autre sans créer d'objets. |

---

## Exemple concret de la vie réelle : le paiement en ligne

Sur un site e-commerce, le `Panier` doit encaisser le client, mais il se fiche de savoir comment l'argent arrive. Il délègue cette tâche à une `StrategiePaiement` (Carte Bancaire, PayPal ou Virement).

### Voir l'implémentation complète (Panier & Paiement)

```ts group="paiement" title="Boutique.ts"
// Le contrat (Interface)
interface MoyenPaiement {
  payer(montant: number): void;
}

// Les deux stratégies
class CarteBancaire implements MoyenPaiement {
  payer(montant: number) {
    console.log(`Paiement de ${montant}€ par Carte.`);
  }
}

class PayPal implements MoyenPaiement {
  payer(montant: number) {
    console.log(`Paiement de ${montant}€ via PayPal.`);
  }
}

// Le Panier (Contexte)
class Panier {
  private moyenChoisi?: MoyenPaiement;

  choisirMoyen(moyen: MoyenPaiement) {
    this.moyenChoisi = moyen;
  }

  validerCommande(total: number) {
    this.moyenChoisi?.payer(total);
  }
}

// Utilisation
const monPanier = new Panier();
monPanier.choisirMoyen(new CarteBancaire());
monPanier.validerCommande(45);
```

```java group="paiement" title="Boutique.java"
// Le contrat (Interface)
interface MoyenPaiement {
    void payer(int montant);
}

// Les deux stratégies
class CarteBancaire implements MoyenPaiement {
    public void payer(int montant) {
        System.out.println("Paiement de " + montant + "€ par Carte.");
    }
}

class PayPal implements MoyenPaiement {
    public void payer(int montant) {
        System.out.println("Paiement de " + montant + "€ via PayPal.");
    }
}

// Le Panier (Contexte)
class Panier {
    private MoyenPaiement moyenChoisi;

    public void choisirMoyen(MoyenPaiement moyen) {
        this.moyenChoisi = moyen;
    }

    public void validerCommande(int total) {
        this.moyenChoisi.payer(total);
    }
}

// Utilisation
public class Boutique {
    public static void main(String[] args) {
        Panier monPanier = new Panier();
        monPanier.choisirMoyen(new CarteBancaire());
        monPanier.validerCommande(45);
    }
}
```

```cs group="paiement" title="Boutique.cs"
// Le contrat (Interface)
interface IMoyenPaiement
{
    void Payer(int montant);
}

// Les deux stratégies
class CarteBancaire : IMoyenPaiement
{
    public void Payer(int montant) => Console.WriteLine($"Paiement de {montant}€ par Carte.");
}

class PayPal : IMoyenPaiement
{
    public void Payer(int montant) => Console.WriteLine($"Paiement de {montant}€ via PayPal.");
}

// Le Panier (Contexte)
class Panier
{
    private IMoyenPaiement? _moyenChoisi;

    public void ChoisirMoyen(IMoyenPaiement moyen) => _moyenChoisi = moyen;

    public void ValiderCommande(int total) => _moyenChoisi?.Payer(total);
}

// Utilisation
var monPanier = new Panier();
monPanier.ChoisirMoyen(new CarteBancaire());
monPanier.ValiderCommande(45);
```

```python group="paiement" title="boutique.py"
from typing import Protocol


# Le contrat (Protocol)
class MoyenPaiement(Protocol):
    def payer(self, montant: int) -> None: ...


# Les deux stratégies
class CarteBancaire:
    def payer(self, montant: int) -> None:
        print(f"Paiement de {montant}€ par Carte.")


class PayPal:
    def payer(self, montant: int) -> None:
        print(f"Paiement de {montant}€ via PayPal.")


# Le Panier (Contexte)
class Panier:
    def __init__(self) -> None:
        self._moyen_choisi: MoyenPaiement | None = None

    def choisir_moyen(self, moyen: MoyenPaiement) -> None:
        self._moyen_choisi = moyen

    def valider_commande(self, total: int) -> None:
        if self._moyen_choisi is not None:
            self._moyen_choisi.payer(total)


# Utilisation
mon_panier = Panier()
mon_panier.choisir_moyen(CarteBancaire())
mon_panier.valider_commande(45)
```

---

## Exercice pratique

### Énoncé
Vous développez l'application `NavigateurGPS`. Pour l'instant, le code utilise un gros bloc `if / else` pour calculer le temps de trajet selon le mode de transport choisi (Voiture ou Vélo).

```ts group="exo-enonce" title="NavigateurGPS.ts"
// Code actuel (à refactoriser)
export class NavigateurGPS {
  afficherTrajet(depart: string, arrivee: string, mode: string) {
    if (mode === "VOITURE") {
      console.log(`Trajet rapide par l'autoroute de ${depart} à ${arrivee}.`);
    } else if (mode === "VELO") {
      console.log(`Trajet par les pistes cyclables de ${depart} à ${arrivee}.`);
    }
  }
}
```

```java group="exo-enonce" title="NavigateurGPS.java"
// Code actuel (à refactoriser)
public class NavigateurGPS {
    public void afficherTrajet(String depart, String arrivee, String mode) {
        if (mode.equals("VOITURE")) {
            System.out.println("Trajet rapide par l'autoroute de " + depart + " à " + arrivee + ".");
        } else if (mode.equals("VELO")) {
            System.out.println("Trajet par les pistes cyclables de " + depart + " à " + arrivee + ".");
        }
    }
}
```

```cs group="exo-enonce" title="NavigateurGPS.cs"
// Code actuel (à refactoriser)
public class NavigateurGPS
{
    public void AfficherTrajet(string depart, string arrivee, string mode)
    {
        if (mode == "VOITURE")
        {
            Console.WriteLine($"Trajet rapide par l'autoroute de {depart} à {arrivee}.");
        }
        else if (mode == "VELO")
        {
            Console.WriteLine($"Trajet par les pistes cyclables de {depart} à {arrivee}.");
        }
    }
}
```

```python group="exo-enonce" title="navigateur_gps.py"
# Code actuel (à refactoriser)
class NavigateurGPS:
    def afficher_trajet(self, depart: str, arrivee: str, mode: str) -> None:
        if mode == "VOITURE":
            print(f"Trajet rapide par l'autoroute de {depart} à {arrivee}.")
        elif mode == "VELO":
            print(f"Trajet par les pistes cyclables de {depart} à {arrivee}.")
```

### Mission
- Refactorisez ce code en appliquant le pattern Stratégie pour supprimer les `if / else`.
- Ajoutez le mode Trottinette (`StrategieTrottinette`) sans modifier le code de la classe `NavigateurGPS`.

---

## Correction étape par étape

### Étape 1 : Créer l'interface

On définit le contrat commun à tous les moyens de transport.

```ts group="exo-etape1" title="StrategieItineraire.ts"
export interface StrategieItineraire {
  calculerTrajet(depart: string, arrivee: string): void;
}
```

```java group="exo-etape1" title="StrategieItineraire.java"
public interface StrategieItineraire {
    void calculerTrajet(String depart, String arrivee);
}
```

```cs group="exo-etape1" title="IStrategieItineraire.cs"
public interface IStrategieItineraire
{
    void CalculerTrajet(string depart, string arrivee);
}
```

```python group="exo-etape1" title="strategie_itineraire.py"
from typing import Protocol


class StrategieItineraire(Protocol):
    def calculer_trajet(self, depart: str, arrivee: str) -> None: ...
```

### Étape 2 : Créer les stratégies concrètes (les modules spécialisés)

Chaque mode de transport a sa propre classe qui implémente l'interface.

```ts group="exo-etape2" title="Strategies.ts"
// Module Voiture
export class StrategieVoiture implements StrategieItineraire {
  calculerTrajet(depart: string, arrivee: string) {
    console.log(`Trajet rapide par l'autoroute de ${depart} à ${arrivee}.`);
  }
}

// Module Vélo
export class StrategieVelo implements StrategieItineraire {
  calculerTrajet(depart: string, arrivee: string) {
    console.log(`Trajet par les pistes cyclables de ${depart} à ${arrivee}.`);
  }
}

// Nouveau Module : Trottinette (ajouté sans toucher au reste !)
export class StrategieTrottinette implements StrategieItineraire {
  calculerTrajet(depart: string, arrivee: string) {
    console.log(`Trajet urbain sécurisé en trottinette de ${depart} à ${arrivee}.`);
  }
}
```

```java group="exo-etape2" title="Strategies.java"
// Module Voiture
public class StrategieVoiture implements StrategieItineraire {
    @Override
    public void calculerTrajet(String depart, String arrivee) {
        System.out.println("Trajet rapide par l'autoroute de " + depart + " à " + arrivee + ".");
    }
}

// Module Vélo
public class StrategieVelo implements StrategieItineraire {
    @Override
    public void calculerTrajet(String depart, String arrivee) {
        System.out.println("Trajet par les pistes cyclables de " + depart + " à " + arrivee + ".");
    }
}

// Nouveau Module : Trottinette (ajouté sans toucher au reste !)
public class StrategieTrottinette implements StrategieItineraire {
    @Override
    public void calculerTrajet(String depart, String arrivee) {
        System.out.println("Trajet urbain sécurisé en trottinette de " + depart + " à " + arrivee + ".");
    }
}
```

```cs group="exo-etape2" title="Strategies.cs"
// Module Voiture
public class StrategieVoiture : IStrategieItineraire
{
    public void CalculerTrajet(string depart, string arrivee)
        => Console.WriteLine($"Trajet rapide par l'autoroute de {depart} à {arrivee}.");
}

// Module Vélo
public class StrategieVelo : IStrategieItineraire
{
    public void CalculerTrajet(string depart, string arrivee)
        => Console.WriteLine($"Trajet par les pistes cyclables de {depart} à {arrivee}.");
}

// Nouveau Module : Trottinette (ajouté sans toucher au reste !)
public class StrategieTrottinette : IStrategieItineraire
{
    public void CalculerTrajet(string depart, string arrivee)
        => Console.WriteLine($"Trajet urbain sécurisé en trottinette de {depart} à {arrivee}.");
}
```

```python group="exo-etape2" title="strategies.py"
# Module Voiture
class StrategieVoiture:
    def calculer_trajet(self, depart: str, arrivee: str) -> None:
        print(f"Trajet rapide par l'autoroute de {depart} à {arrivee}.")


# Module Vélo
class StrategieVelo:
    def calculer_trajet(self, depart: str, arrivee: str) -> None:
        print(f"Trajet par les pistes cyclables de {depart} à {arrivee}.")


# Nouveau Module : Trottinette (ajouté sans toucher au reste !)
class StrategieTrottinette:
    def calculer_trajet(self, depart: str, arrivee: str) -> None:
        print(f"Trajet urbain sécurisé en trottinette de {depart} à {arrivee}.")
```

### Étape 3 : Nettoyer le Contexte (NavigateurGPS)

Le GPS ne fait plus aucun choix lui-même, il exécute simplement la stratégie branchée.

```ts group="exo-etape3" title="NavigateurGPS.ts"
export class NavigateurGPS {
  private strategieActuelle?: StrategieItineraire;

  // Permet de changer de mode de transport en un clic
  definirStrategie(nouvelleStrategie: StrategieItineraire) {
    this.strategieActuelle = nouvelleStrategie;
  }

  // Délègue le calcul au module actif
  afficherTrajet(depart: string, arrivee: string) {
    if (!this.strategieActuelle) {
      console.log("Veuillez choisir un mode de transport.");
      return;
    }
    this.strategieActuelle.calculerTrajet(depart, arrivee);
  }
}
```

```java group="exo-etape3" title="NavigateurGPS.java"
public class NavigateurGPS {
    private StrategieItineraire strategieActuelle;

    // Permet de changer de mode de transport en un clic
    public void definirStrategie(StrategieItineraire nouvelleStrategie) {
        this.strategieActuelle = nouvelleStrategie;
    }

    // Délègue le calcul au module actif
    public void afficherTrajet(String depart, String arrivee) {
        if (strategieActuelle == null) {
            System.out.println("Veuillez choisir un mode de transport.");
            return;
        }
        strategieActuelle.calculerTrajet(depart, arrivee);
    }
}
```

```cs group="exo-etape3" title="NavigateurGPS.cs"
public class NavigateurGPS
{
    private IStrategieItineraire? _strategieActuelle;

    // Permet de changer de mode de transport en un clic
    public void DefinirStrategie(IStrategieItineraire nouvelleStrategie)
        => _strategieActuelle = nouvelleStrategie;

    // Délègue le calcul au module actif
    public void AfficherTrajet(string depart, string arrivee)
    {
        if (_strategieActuelle is null)
        {
            Console.WriteLine("Veuillez choisir un mode de transport.");
            return;
        }
        _strategieActuelle.CalculerTrajet(depart, arrivee);
    }
}
```

```python group="exo-etape3" title="navigateur_gps.py"
class NavigateurGPS:
    def __init__(self) -> None:
        self._strategie_actuelle: StrategieItineraire | None = None

    # Permet de changer de mode de transport en un clic
    def definir_strategie(self, nouvelle_strategie: StrategieItineraire) -> None:
        self._strategie_actuelle = nouvelle_strategie

    # Délègue le calcul au module actif
    def afficher_trajet(self, depart: str, arrivee: str) -> None:
        if self._strategie_actuelle is None:
            print("Veuillez choisir un mode de transport.")
            return
        self._strategie_actuelle.calculer_trajet(depart, arrivee)
```

### Étape 4 : Tester l'application

On simule l'utilisateur qui change d'avis en direct sur son téléphone.

```ts group="exo-etape4" title="Application.ts"
const monGPS = new NavigateurGPS();

// L'utilisateur part en voiture
monGPS.definirStrategie(new StrategieVoiture());
monGPS.afficherTrajet("Dijon", "Beaune");

// Finalement, il prend son vélo
monGPS.definirStrategie(new StrategieVelo());
monGPS.afficherTrajet("Dijon", "Beaune");

// Il teste le nouveau mode trottinette
monGPS.definirStrategie(new StrategieTrottinette());
monGPS.afficherTrajet("Dijon", "Beaune");
```

```java group="exo-etape4" title="Application.java"
public class Application {
    public static void main(String[] args) {
        NavigateurGPS monGPS = new NavigateurGPS();

        // L'utilisateur part en voiture
        monGPS.definirStrategie(new StrategieVoiture());
        monGPS.afficherTrajet("Dijon", "Beaune");

        // Finalement, il prend son vélo
        monGPS.definirStrategie(new StrategieVelo());
        monGPS.afficherTrajet("Dijon", "Beaune");

        // Il teste le nouveau mode trottinette
        monGPS.definirStrategie(new StrategieTrottinette());
        monGPS.afficherTrajet("Dijon", "Beaune");
    }
}
```

```cs group="exo-etape4" title="Application.cs"
var monGPS = new NavigateurGPS();

// L'utilisateur part en voiture
monGPS.DefinirStrategie(new StrategieVoiture());
monGPS.AfficherTrajet("Dijon", "Beaune");

// Finalement, il prend son vélo
monGPS.DefinirStrategie(new StrategieVelo());
monGPS.AfficherTrajet("Dijon", "Beaune");

// Il teste le nouveau mode trottinette
monGPS.DefinirStrategie(new StrategieTrottinette());
monGPS.AfficherTrajet("Dijon", "Beaune");
```

```python group="exo-etape4" title="application.py"
mon_gps = NavigateurGPS()

# L'utilisateur part en voiture
mon_gps.definir_strategie(StrategieVoiture())
mon_gps.afficher_trajet("Dijon", "Beaune")

# Finalement, il prend son vélo
mon_gps.definir_strategie(StrategieVelo())
mon_gps.afficher_trajet("Dijon", "Beaune")

# Il teste le nouveau mode trottinette
mon_gps.definir_strategie(StrategieTrottinette())
mon_gps.afficher_trajet("Dijon", "Beaune")
```

**Résultat affiché :**

```
Trajet rapide par l'autoroute de Dijon à Beaune.
Trajet par les pistes cyclables de Dijon à Beaune.
Trajet urbain sécurisé en trottinette de Dijon à Beaune.
```

## Sources :

- [Refactoring Guru - Strategy Pattern](https://refactoring.guru/design-patterns/strategy)
- [Wikipedia - Strategy Pattern](https://en.wikipedia.org/wiki/Strategy_pattern)
- [Java Design Patterns - Strategy](https://java-design-patterns.com/patterns/strategy/)
- [Baeldung - Strategy Pattern in Java](https://www.baeldung.com/java-strategy-pattern)

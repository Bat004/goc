---
id: state
number: 20
symbol: St
name: State
name_fr: État
aliases: [Objects for States]
family: behavioral
scope: [object]
intent: "Permettre à un objet de modifier son comportement lorsque son état interne change ; l'objet semblera avoir changé de classe."
authors: [ilay-selin]
updated: 2026-12-06
status: published
related:
  - { id: strategy }
  - { id: flyweight }
  - { id: singleton }
source: https://refactoring.guru/fr/design-patterns/state
---
  # State Pattern
## Qu’est-ce qu’un "State Pattern"?

C'est un motif de conception comportementale (behavioral) qui modifie le comportement d'un objet en fonction de la situation dans laquelle il se trouve. Ce modèle est utilisé pour gérer l'état d'un objet complexe et son comportement lié à cette situation.

L'idée principale de ce concept est statebasé sur l'idée qu'il y a un nombre limité de situations (états) dans lesquelles le programme peut être trouvé à tout moment". Pour chaque état différent, le programme affiche un comportement différent et peut être instantanément passé d'un état à un autre. Selon l'état dans lequel il se trouve, le programme peut ou non assurer la transition vers d'autres États. C’est ce qu’on appelle les règles de transition/changement.

## Le Problème

On rencontre certains problèmes graves lorsqu'on n'utilise pas un patron de conception dans le code qui contient énormes blocs de conditions.

+ Blocs conditionnels géants et dispersés (if-else / switch) : Devoir vérifier " Dans quel état suis-je actuellement ? " à chaque action de l'objet alourdit le code et le rend difficile à lire.

+ Risque de tout casser lors de l'ajout d'un nouvel état : Lorsqu'un nouvel état est ajouté, il faut modifier toutes les méthodes existantes pour y insérer de nouvelles conditions ; un seul oubli entraîne des bugs silencieux.

+ Dispersion des règles de transition : Lorsque les règles définissant de quel état on passe à un autre et quels effets secondaires sont déclenchés sont éparpillées dans différentes méthodes, il devient difficile de suivre le flux des états.

+ Surcharge de responsabilités pour un seul objet de Mario : La représantaion principale de mario (normal Mario) conserve non seulement ses propres données, mais doit également connaître les règles de comportement de tous les états possibles ; à mesure que la classe grandit, sa maintenance devient plus lourde.

### Exemple
Imaginons le jeu de " Mario ".  Il y a des bouton fixes (pour manger champignon, sauter, lancer feu, etc...).

Idée principale : Chaque état regroupe son apparence (visuel) et ses règles (actions) au même endroit.

Les 4 représentations de Mario :

+ État Small (Petit) : Apparence petite -> S'il touche un Gomba, c'est Game Over.
+ État Big (Grand) : Apparence grande -> S'il touche un Gomba, il redevient Small.
+ État Étoile : Apparence clignotante -> S'il touche un Gomba, il élimine l'ennemi.
+ État Feu : Costume rouge et blanc -> Il peut lancer des boules de feu.

## La Solution

Pour mieux comprendre la logique de ce design pattern, il faut changer notre façon d'organiser le code. Au lieu d'avoir un seul " gros cerveau " qui essaie de tout gérer avec des dizaines de conditions, on découpe le problème en trois parties simples et indépendantes:

### 1. Le personnage principal (Mario)

+ Dans cette architecture, Mario ne cherche pas à savoir comment il doit réagir face aux événements du jeu. 

+ Son rôle devient très simple : il garde uniquement en mémoire son " costume " actuel (son état). 

+ Dès qu'une action se produit dans le jeu, Mario ne réfléchit pas ; il transmet directement l'information à son costume du moment et lui demande : " Que dois-je faire maintenant ? ".

+ En programmation, on appelle cela la délégation.

### 2. La Liste d'Actions (Le Contrat)

+ Pour que Mario puisse communiquer facilement avec n'importe quel costume, il faut établir une règle commune. 

+ Cette liste d'actions fonctionne exactement comme les boutons d'une manette (par exemple : toucherEnnemi(), prendreChampignon(), ou tirer()). 

+ Ce contrat garantit que, peu importe le costume porté par Mario, il saura toujours répondre aux mêmes commandes de base, même si le résultat final à l'écran est différent.

### 3. Les Différents États (PetitMario, MarioFeu, MarioÉtoile...)

+ Chaque état est conçu comme une petite boîte séparée et autonome qui ne contient que ses propres règles. 

+ Par exemple, la boîte PetitMario sait uniquement ce qui se passe quand Mario est petit (s'il touche un ennemi, la partie est perdue). 

+ La boîte MarioÉtoile, elle, sait qu'elle doit éliminer l'ennemi au contact. 

+ De plus, chaque boîte est capable de changer l'état de Mario : si PetitMario attrape un champignon, c'est lui-même qui va remplacer le costume actuel de Mario par BigMario.

### Avantages 

+ Code propre et lisible : Fini les gigantésques blocks  de if/else: Chaque état a son propre petit ficiher facile à lire. 

+ Facile à évouluer :  Pour créer MarioGlace, on ne crée qu'un seul nouveau fichier.

### Inconvénients 

+ Beaucoup de fichier: Si le jeu de Mario contient 25 transformations differentes, cela nous fait 25 fichiers séparés.

+ Trop lourd pour des petits cas: Si un personnage n'a que 2 états simples, c'est une perte de temps créer tout ce système dès le début.

### Quand choisir  " State pattern " ?

Il faut penser à choisir State pattern: 

+  Lorsqu'il y a plusieurs états bien définis et ses actions changent radicalement selon l'état. 

+ Imaginez que vous travaillez sur un projet d'envergure et que vous remarquez que vous dupliquez les mêmes blocs de conditions (if/else/switch) dans plusieurs fonctions similaires.

### Exemple en Java
On ne représente que 3 états de Mario sans utiliser State Pattern;
1 = petit , 2 = grand , 3 = feu. 

 ``` java
 
 public class JoueurMario {
     private int etat = 1;

     public void attaquer() {
         if(etat == 1) {
             System.out.println("Sauter pour écraser l'ennemi");
         }
         else if(etat == 2) {
             System.out.println("Sauter plus puissant avec onde de choc");
         }   
         else if(etat == 3) {
             System.out.println("Lancer une boule de feu");
         }
         else {
             System.out.println("État inconnu!");
         }
     }

     public void prendreChampignon() {
         if(etat == 1) {
             System.out.println("Devient grand Mario");
         } 
         else if(etat == 2) {
             System.out.println("Dèjà grand : Gagne 1000 points");
         }
         else if(etat == 3) {
             System.out.println("Déjà en mode de feu : Gagne 1000 points");
         }
         else {
             System.out.println("État inconnu!");
         }
     }

     public void subirDegat() {
         if(etat == 1) {
             System.out.println("Mario mort : Game over !");
         }
         else if(etat == 2) {
             System.out.println("Redevient petit Mario");
         }
         else if(etat == 3) {
             System.out.println("Redevient petit Mario");
         }
         else {
             System.out.println("État inconnu!");
         }
     }

     public static void main(String[] args) {
         JoueurMario mario = new JoueurMario();
         mario.attaquer();
         mario.prendreChampignon();
         mario.attaquer();
         mario.subirDegat();
     }
 }
 ```

<h3 id="hedef">Exercice en Java</h3>

On représente ses 3 états avec State Pattern.

Faisons étape par étape.

### 1 : Créer une interface commune. 

+ On définit une méthode commune qui réagit à l'appui sur le bouton en recevant le contexte. 

+ Dans l'exemple de Mario, on a trois actions differentes : attaquer, prendreChampignon et subirDegat. Pour permettrer aux classes d'état de modifier l'état de Mario, on donne à chaque méthode le paramètre "JoueurMario" .  

``` java
interface EtatMario {
    void attaquer(JoueurMario mario);
    void prendreChampignon(JoueurMario mario);
    void subirDegat(JoueurMario mario );
}
```
### 2 : Créer la classe "PetitMario" 

+ On prend les blocs `etat == 1` du code initial et les déplace dans PetitMario. Lorsque le champignon apparaît, nous ajoutons également la transition vers l'état GrandMario (mario.setEtat(...)) :

``` java
 class PetitMario implements EtatMario {
    @Override // polymorphisme
    public void attaquer(JoueurMario mario) {
        System.out.println("Sauter pour écraser l'ennemi");
    }

    @Override
    public void prendreChampignon(JoueurMario mario) {
        System.out.println("Devient grand Mario");
        mario.setEtat(new GrandMario());
    }

    @Override
    public void subirDegat(JoueurMario mario) {
        System.out.println("Mario mort : Game over !");
    }
}
```

### 3: Créer la classe "GrandMario"

+ On prends maintenant les comportements définis dans les conditions `etat == 2` à la classe GrandMario. 

+ Mario redevient PetitMario lorsqu'elle subit des dégâts dans cette classe. 

``` java
 class GrandMario implements EtatMario {
    @Override
    public void attaquer(JoueurMario mario) {
        System.out.println("Sauter plus puissant avec onde de choc");
    }

    @Override
    public void prendreChampignon(JoueurMario mario) {
        System.out.println("Déjà grand : Gagne 1000 points");
    }

    @Override 
    public void subirDegat(JoueurMario mario) {
        System.out.println("Redevient petit Mario");
        mario.setEtat(new PetitMario());
    }
}
```

### 4 : Créer la classe "FeuMario" 

+ Ensuite, on a les blocs `etat == 3`. On les déplace vers la classe FeuMario.

``` java
 class FeuMario implements EtatMario {
    @Override
    public void attaquer(JoueurMario mario) {
        System.out.println("Lancer une boule de feu");
    }

    @Override
    public void prendreChampignon(JoueurMario mario) {
        System.out.println("Déjà en mode de feu:  Gagne 1000 points");
    }

    @Override 
    public void subirDegat(JoueurMario mario) {
        System.out.println("Redevient petit mario");
        mario.setEtat(new PetitMario());
    }
}
```

### 5 : Enlever les blocs de "if/else" dans la classe de "JoueurMario"

+ Enfin, on supprime `private int etat = 1;` et tous les blocs `if/else if`.

+ On le remplace par le champ `EtatMario` etat et la méthode `setEtat(...)`.

``` java
public class JoueurMario {
    private EtatMario etat;

    public JoueurMario() {
        this.etat = new  PetitMario();
    }

    public void setEtat(EtatMario nouvelEtat) {
        this.etat = nouvelEtat;
    }
    
   public void attaquer(){
       etat.attaquer(this);
   }

   public void prendreChampignon() {
       etat.prendreChampignon(this);
   }

   public void subirDegat() {
       etat.subirDegat(this);
   }

   public static void main(String[] args) {
       JoueurMario mario = new JoueurMario();
       mario.attaquer();
       mario.prendreChampignon();
       mario.attaquer();
       mario.subirDegat();
   }
} 
```

### À RETENIR !

+ Polymorphisme: JoueurMario appelle simplement etat.attaquer(this) sans if/else ; Java exécute automatiquement la méthode de l'état actif (PetitMario, GrandMario ou FeuMario), chacun réagissant à sa façon.

### Quand l'éviter ?

Il faut penser à éviter : 

+ Lorsqu'il n'y a que 2 états simples qui ne changeront jamais. 

Par exemple : "lampe allumée / eteinte :

``` Java
public class Lampe {
    private boolean allumee = false;

    public void appuyerBouton() {
        allumee = !allumee;
        System.out.println(allumee ? "Lampe allumée." : "Lampe éteinte.");
    }

    public static void main(String[] args) {
        Lampe lampe = new Lampe();
        lampe.appuyerBouton(); // Lampe allumée.
        lampe.appuyerBouton(); // Lampe éteinte.
    }
}
```
## Peut-on combiner avec d'autres langages de programation ?

On peut combiner "State pattern" avec le "Singleton". 

+ Dans le jeu, l'état de PetitMario n'a pas besoin d'être recréé à chaque fois lorsqu'on perd un pouvoir. 

+ Cela permet d'économiser la mémoire dans le RAM.

## Est-il incompatible avec d'autres patterns? 

Il n'y a pas d'incompatibilité technique cependant : 

+ On ne l'utilise pas avec strategy pattern" pour le même problème. 

+ Parce que "strategy pattern" laisse le joueur choisir méthode manuellement alors que "state pattern" fait tout automatiquement. 


## Alternatives pour "State pattern" ?

On peut utiliser les conditions classiques au lieu de state pattern (if/else/switch). 

+ On peut les utiliser pour des petits projets qui ne contiennent pas plusieurs differents états pour le même personnage (comme dans l'exemple de Mario). 


## Compatibilité avec les langages 

"State pattern" est compatible avec les langages orientés objet (OOP). 

+ Langages prenant en charge les classes abstraites (Java, C#, TypeScript, C++): Vous définissez une interface commune (comme EtatMario) ou une classe abstraite; chaque classe d’état l’implémente.

+ Vous pouvez consulter [l'exemple qu'on a créé étape par étape avec Java](#hedef) ci-dessus.


### Exemple en langage C

```c
#include <stdio.h>

typedef enum {
    PETIT,
    GRAND,
    FEU
} 
EtatMario;

typedef struct {
    EtatMario etat;
} 
JoueurMario ; 

void attaquer(JoueurMario *m) {
    switch (m->etat) {
        case PETIT:   
            printf("Sauter pour écraser l'ennemi\n"); break;
        case GRAND:
            printf("Sauter plus puissant avec onde de choc\n"); break ;
        case FEU:
            printf("Lancer une boule de feu\n"); break;
    }
}

void prendreChampignon(JoueurMario *m) {
    if(m->etat == PETIT) {
        m->etat = GRAND; 
        printf("Devient grand Mario\n");
    }
    else {
        printf("Deja grand ou en feu : +1000 points\n");
    }
}
int main(void) {
    JoueurMario mario = {.etat = PETIT};
    attaquer(&mario);
    prendreChampignon(&mario);
    attaquer(&mario);
    return 0; 
}
```

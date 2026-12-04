---
id: chain-of-responsibility
number: 13
symbol: Ch
name: Chain of Responsibility
name_fr: Chaîne de responsabilité
aliases: [CoR]
family: behavioral
scope: [object]
intent: "Faire passer une requête de maillon en maillon jusqu'à ce que l'un d'eux la traite."
authors: [jean-nicolas-arriero]
updated: 2026-11-30
status: published
related:
  - { id: command }
source: https://refactoring.guru/fr/design-patterns/chain-of-responsibility
---

## Définitions et fondamentaux

### Qu'est-ce qu'un *design pattern* ?

Un **design pattern** (ou patron de conception) est une solution éprouvée et réutilisable à un problème courant d'architecture logicielle. Ce n'est pas un bout de code à copier-coller tel quel, mais plutôt un modèle de réflexion qui aide à organiser ses classes et leurs interactions pour garder un code propre, souple et facile à maintenir.

### La catégorie des *design patterns* de comportement

Les *design patterns* classiques (décrits par le *Gang of Four*) sont classés en trois grandes familles : création, structure et **comportement** (*Behavioral Design Patterns*).

Le *Chain of Responsibility* fait partie des *design patterns* de comportement. Cette famille s'intéresse aux algorithmes et à la manière dont les responsabilités sont réparties entre les objets. On ne regarde plus seulement comment les objets sont structurés, mais surtout comment ils communiquent et collaborent entre eux à l'exécution.

### Qu'est-ce que le *Chain of Responsibility* ?

Le **Chain of Responsibility** (Chaîne de responsabilité) permet de faire circuler une requête le long d'une chaîne de gestionnaires appelés **handlers**.

Quand un *handler* reçoit la requête, il a un rôle simple et autonome : soit il la traite (et peut décider de couper la chaîne, par exemple en cas d'erreur ou une fois le problème réglé), soit il la passe au *handler* suivant. De son côté, l'émetteur de la requête n'a pas besoin de savoir quel *handler* précis va finalement la traiter ou la bloquer.

### Diagramme de classe générique

```mermaid
classDiagram
    accTitle: Diagramme de classes générique du Chain of Responsibility
    accDescr: Le client envoie la requête à un Handler abstrait, qui garde une référence vers le handler suivant (next) et expose setNext, handle et passToNext. ConcreteHandlerA et ConcreteHandlerB héritent de Handler et implémentent handle.
    class Client

    class Handler {
        <<abstract>>
        -next: Handler
        +setNext(next: Handler) Handler
        +handle(request: Request)*
        #passToNext(request: Request)
    }

    class ConcreteHandlerA {
        +handle(request: Request)
    }

    class ConcreteHandlerB {
        +handle(request: Request)
    }

    Client --> Handler : envoie la requête
    Handler o--> "0..1" Handler : next
    Handler <|-- ConcreteHandlerA
    Handler <|-- ConcreteHandlerB
```

## Contexte : l'analogie des deux aéroports

Pour voir concrètement à quoi sert ce pattern, prenons le parcours d'embarquement dans deux aéroports qui fonctionnent différemment. Dans cette analogie, **le passager représente la requête** qui arrive dans notre système, et **les contrôles représentent les vérifications** à passer avant de pouvoir monter dans l'avion.

### Aéroport A : le poste de sécurité unique

Dans l'**Aéroport A**, il n'y a qu'un seul poste de contrôle tenu par un unique agent. Cet agent doit tout faire à la suite : vérifier le billet, passer le sac au scanner, puis contrôler le passeport.

Tant que l'aéroport ne gère que deux types de vols (International et Intérieur), le tableau des règles reste très simple :

| Vérification | Vol International | Vol Intérieur |
| ----- | ----- | ----- |
| **Billet** | ✅ | ✅ |
| **Scanner** | ✅ | ✅ |
| **Passeport** | ✅ | ❌ |

Dans ce cas minimaliste, l'agent unique s'en sort sans problème : il lui suffit de retenir une seule exception (*« si c'est un vol intérieur, je ne demande pas le passeport »*).

### Aéroport B : les postes de sécurité séparés

Dans l'**Aéroport B** (celui qu'on connaît dans la vraie vie), les contrôles sont découpés en plusieurs postes indépendants. Chaque poste a un agent spécialisé qui ne gère qu'une seule tâche :

* Un agent vérifie uniquement le **billet**.
* Un agent s'occupe uniquement du **scanner** de sécurité.
* Un agent contrôle uniquement le **passeport**.

Si un contrôle échoue, le passager est bloqué sur place. Si tout est bon, il avance au poste suivant.

### Quand la complexité explose

Imaginons maintenant que l'aéroport grandisse et doive gérer **5 typologies de parcours** (*Hors-Schengen, Vol Schengen, Vol Intérieur, Transit, Équipage*) et **5 vérifications** (*Billet, Badge, Scanner, Passeport, Visa*) :

| Vérification | Hors-Schengen | Vol Schengen | Vol Intérieur | Transit | Équipage |
| ----- | ----- | ----- | ----- | ----- | ----- |
| **Billet** | ✅ | ✅ | ✅ | ❌ | ❌ |
| **Badge** | ❌ | ❌ | ❌ | ❌ | ✅ |
| **Scanner** | ✅ | ✅ | ✅ | ✅ | ✅ |
| **Passeport** | ✅ | ✅ | ❌ | ✅ | ❌ |
| **Visa** | ✅ | ❌ | ❌ | ❌ | ❌ |

C'est là que la différence entre l'Aéroport A et l'Aéroport B devient flagrante, aussi bien dans le monde réel que dans notre code.

## Exposition du problème : l'Aéroport A en code

On peut représenter un passager (notre requête) avec un simple `record` Java :

```java
public record Passager(
    String typeVol,
    boolean aBillet,
    boolean aBadge,
    boolean sacConforme,
    boolean aPasseport,
    boolean aVisa
) {}
```

Sans *Chain of Responsibility*, l'approche « poste unique » de l'Aéroport A finit presque toujours dans l'un de ces deux pièges : la duplication de code ou l'usine à gaz monolithique.

### Approche 1 : Dupliquer les vérifications par méthode

Si on crée une méthode dédiée par typologie de vol, on se retrouve vite à copier-coller les mêmes vérifications un peu partout :

```java
public class AeroportA {

    public boolean embarquerHorsSchengen(Passager p) {
        if (!p.aBillet()) return false;      // Dupliqué
        if (!p.sacConforme()) return false;  // Dupliqué
        if (!p.aPasseport()) return false;   // Dupliqué
        if (!p.aVisa()) return false;
        return true;
    }

    public boolean embarquerVolSchengen(Passager p) {
        if (!p.aBillet()) return false;      // Dupliqué
        if (!p.sacConforme()) return false;  // Dupliqué
        if (!p.aPasseport()) return false;   // Dupliqué
        return true;
    }

    public boolean embarquerEquipage(Passager p) {
        if (!p.aBadge()) return false;
        if (!p.sacConforme()) return false;  // Dupliqué
        return true;
    }
}
```

### Approche 2 : Le « super-agent » bourré de `if / else`

Pour éviter de dupliquer les méthodes, on peut tout regrouper dans une seule méthode `embarquer(Passager p)` avec des conditions imbriquées selon `p.typeVol()`. C'est l'équivalent de notre agent unique qui doit consulter un manuel rempli d'exceptions pour chaque passager qui arrive devant lui :

```java
public class AeroportAMonolithique {

    public boolean embarquer(Passager p) {
        if (p.typeVol().equals("EQUIPAGE")) {
            if (!p.aBadge()) return false;
            return p.sacConforme();
        }

        if (!p.typeVol().equals("TRANSIT") && !p.aBillet()) return false;
        if (!p.sacConforme()) return false;

        if (p.typeVol().equals("HORS_SCHENGEN")) {
            return p.aPasseport() && p.aVisa();
        } else if (p.typeVol().equals("SCHENGEN") || p.typeVol().equals("TRANSIT")) {
            return p.aPasseport();
        }

        return true; // Vol Intérieur
    }
}
```

### Les conséquences quand on veut faire évoluer le code

Sur un vrai projet, chaque `if` cache souvent des dizaines de lignes (appels à une base de données, vérification de tokens, logs, règles métier). Avec l'architecture de l'Aéroport A, les problèmes s'accumulent vite :

* **Maintenance risquée :** Si la réglementation du scanner change (par exemple une nouvelle règle sur les liquides), il faut penser à modifier la logique dans toutes les méthodes où elle a été dupliquée. Un seul oubli suffit à créer une faille.
* **Charge mentale et bugs :** Dans la version monolithique, ajouter une 6ᵉ typologie de vol (comme un mineur non accompagné) ou un nouveau contrôle oblige à toucher à une méthode déjà lourde, avec le risque de casser un parcours qui marchait très bien.
* **Violation du SRP (*Single Responsibility Principle*) :** La classe `AeroportA` gère en même temps les billets, les badges, les scanners, les passeports et les visas.
* **Conflits en équipe :** Si trois développeurs doivent modifier en même temps les règles du billet, du scanner et du visa, tout le monde travaille dans le même fichier et les conflits Git s'enchaînent.

## La solution : l'Aéroport B avec *Chain of Responsibility*

En appliquant le *Chain of Responsibility*, on transforme chaque poste de contrôle de l'Aéroport B en un **handler** indépendant.

### Diagramme de classe de l'Aéroport B

```mermaid
classDiagram
    accTitle: Diagramme de classes de l'Aéroport B
    accDescr: ControleHandler est une classe abstraite qui vérifie un Passager et garde une référence vers le contrôle suivant. Cinq handlers concrets en héritent : BilletHandler, BadgeHandler, ScannerHandler, PasseportHandler et VisaHandler, chacun avec sa méthode verifier.
    class Passager {
        +typeVol: String
        +aBillet: boolean
        +aBadge: boolean
        +sacConforme: boolean
        +aPasseport: boolean
        +aVisa: boolean
    }

    class ControleHandler {
        <<abstract>>
        -suivant: ControleHandler
        +setNext(suivant: ControleHandler) ControleHandler
        +verifier(p: Passager)* boolean
        #passerAuSuivant(p: Passager) boolean
    }

    class BilletHandler {
        +verifier(p: Passager) boolean
    }

    class BadgeHandler {
        +verifier(p: Passager) boolean
    }

    class ScannerHandler {
        +verifier(p: Passager) boolean
    }

    class PasseportHandler {
        +verifier(p: Passager) boolean
    }

    class VisaHandler {
        +verifier(p: Passager) boolean
    }

    ControleHandler o--> "0..1" ControleHandler : suivant
    ControleHandler ..> Passager : vérifie
    ControleHandler <|-- BilletHandler
    ControleHandler <|-- BadgeHandler
    ControleHandler <|-- ScannerHandler
    ControleHandler <|-- PasseportHandler
    ControleHandler <|-- VisaHandler
```

### Étape 1 : La classe abstraite (la tuyauterie commune)

Cette classe ne contient aucune logique métier d'aéroport. Son seul rôle est de retenir le *handler* suivant et de lui passer le relais si le contrôle courant réussit :

```java
public abstract class ControleHandler {
    private ControleHandler suivant;

    public ControleHandler setNext(ControleHandler suivant) {
        this.suivant = suivant;
        return suivant; // Permet de chaîner les appels proprement
    }

    public abstract boolean verifier(Passager p);

    protected boolean passerAuSuivant(Passager p) {
        if (suivant == null) {
            return true; // Fin de chaîne : tous les contrôles sont validés
        }
        return suivant.verifier(p);
    }
}
```

### Étape 2 : Les *handlers* concrets (un agent = une responsabilité)

Chaque vérification devient une classe autonome. Comme l'agent au scanner de l'Aéroport B qui ne s'occupe jamais des visas, chaque classe n'a qu'un seul job :

```java
public class BilletHandler extends ControleHandler {
    @Override
    public boolean verifier(Passager p) {
        if (!p.aBillet()) return false; // Stoppe la chaîne
        return passerAuSuivant(p);      // Passe au poste suivant
    }
}

public class BadgeHandler extends ControleHandler {
    @Override
    public boolean verifier(Passager p) {
        if (!p.aBadge()) return false;
        return passerAuSuivant(p);
    }
}

public class ScannerHandler extends ControleHandler {
    @Override
    public boolean verifier(Passager p) {
        if (!p.sacConforme()) return false;
        return passerAuSuivant(p);
    }
}

public class PasseportHandler extends ControleHandler {
    @Override
    public boolean verifier(Passager p) {
        if (!p.aPasseport()) return false;
        return passerAuSuivant(p);
    }
}

public class VisaHandler extends ControleHandler {
    @Override
    public boolean verifier(Passager p) {
        if (!p.aVisa()) return false;
        return passerAuSuivant(p);
    }
}
```

### Étape 3 : L'assemblage des parcours à la carte

On réutilise exactement les mêmes briques pour tracer des parcours différents selon le type de vol, sans jamais dupliquer la logique métier :

```java
// Parcours Hors-Schengen : Billet -> Scanner -> Passeport -> Visa
ControleHandler horsSchengen = new BilletHandler();
horsSchengen
    .setNext(new ScannerHandler())
    .setNext(new PasseportHandler())
    .setNext(new VisaHandler());

// Parcours Vol Intérieur : Billet -> Scanner
ControleHandler volInterieur = new BilletHandler();
volInterieur
    .setNext(new ScannerHandler());

// Parcours Équipage : Badge -> Scanner
ControleHandler equipage = new BadgeHandler();
equipage
    .setNext(new ScannerHandler());

// Exécution côté client : on envoie simplement la requête au premier maillon
Passager voyageur = new Passager("INTERIEUR", true, false, true, false, false);

boolean accesInternational = horsSchengen.verifier(voyageur); // false (bloqué par PasseportHandler)
boolean accesInterieur = volInterieur.verifier(voyageur);     // true  (embarquement autorisé)
```

### Ce que ça change quand on veut ajouter du code

Avec ce découpage, faire évoluer le projet devient beaucoup plus simple. Si on doit ajouter un nouveau contrôle (par exemple un `ControleDouaneHandler`), il suffit de créer une nouvelle classe sans toucher une seule ligne des *handlers* existants, ce qui respecte le principe **Open/Closed (OCP)**.

De la même façon, si la règle du scanner évolue, on ne modifie que `ScannerHandler` : tous les parcours (Hors-Schengen, Intérieur, Transit, Équipage) profitent de la mise à jour immédiatement, sans duplication. Enfin, réordonner deux vérifications ou créer une nouvelle typologie de vol ne demande que quelques lignes de configuration, sans toucher au cœur des contrôles.

## Avantages et inconvénients

### Avantages

* **Respect du SRP (*Single Responsibility Principle*) :** Chaque *handler* gère une seule tâche précise. Le code reste court, lisible et facile à tester unitairement.
* **Couplage faible :** Le client ne connaît que le premier maillon de la chaîne, et chaque *handler* ne connaît que son successeur direct, sans rien savoir du reste du parcours.
* **Maintenance sur le long terme :** Même si les règles métier se multiplient, le code reste propre et plusieurs développeurs peuvent travailler en parallèle sur des *handlers* différents sans se marcher dessus.
* **Contrôle de l'ordre d'exécution :** On peut facilement changer l'ordre des étapes ou couper la chaîne dès qu'une condition échoue, ce qui évite d'exécuter des traitements lourds pour rien.

### Inconvénients

Le piège principal de ce pattern, c'est **l'over-engineering sur une codebase simple**. Si on reprend notre analogie avec seulement deux types de vols (International et Intérieur), découper trois petites vérifications en cinq classes différentes revient à sortir un bazooka pour tuer une mouche. Sur un petit projet, briser légèrement le SRP avec quelques `if` reste souvent plus pragmatique (principes *KISS* et *YAGNI*). Le pattern ne devient vraiment rentable que lorsque les combinaisons et la complexité commencent à grossir.

À côté de ça, le **débogage** peut être un peu moins direct : comme la chaîne est assemblée dynamiquement, il faut parfois sauter de classe en classe avec le débogueur pour voir quel maillon a bloqué ou modifié la requête.

Enfin, il existe un **risque de requête non traitée**. Dans les variantes où l'on attend qu'un *handler* prenne en charge une demande (comme un SAV téléphonique), si aucun maillon ne se déclare compétent et qu'on n'a pas prévu de filet de sécurité en fin de chaîne, la requête peut passer à la trappe silencieusement.

## Liens avec d'autres *design patterns*

Dans la pratique, le *Chain of Responsibility* se combine très bien avec certains patterns, mais il est aussi souvent confondu avec d'autres qui lui ressemblent en surface.

### Les patterns complémentaires

* **Composite :** C'est une association très classique. Quand on a une structure en arbre (comme une interface graphique *Fenêtre → Panneau → Bouton* ou le DOM en web), le *Composite* gère la hiérarchie et le *Chain of Responsibility* fait remonter un événement de l'enfant vers ses parents jusqu'à ce qu'un composant le traite.
* **Builder / Factory :** Enchaîner des `.setNext(...)` partout dans le code client finit vite par devenir verbeux. En pratique, on délègue souvent l'assemblage des chaînes (`horsSchengen`, `equipage`, etc.) à un *Builder* ou une *Factory* pour récupérer directement des chaînes prêtes à l'emploi.
* **Command :** On peut encapsuler la requête qui circule dans la chaîne sous forme d'objet *Command*, ce qui facilite la journalisation, la mise en file d'attente ou l'annulation d'une action.

### Les patterns à ne pas confondre

* **Decorator *(le piège le plus courant)* :** Sur le papier, les deux patterns se ressemblent beaucoup, avec des objets qui s'enveloppent les uns les autres via une interface commune. La différence se joue au niveau du comportement : le **Decorator** ajoute des couches de traitement qui s'exécutent *toutes* à la suite, alors que la **Chain of Responsibility** peut couper le flux à n'importe quel moment.
* **Observer :** Les deux font réagir plusieurs objets à une entrée, mais l'**Observer** prévient tous ses abonnés en parallèle (1 vers N), tandis que la **Chain of Responsibility** fait passer la requête séquentiellement, un maillon après l'autre.
* **Mediator :** Les deux réduisent le couplage entre les classes, mais le **Mediator** centralise tout dans un chef d'orchestre unique (en étoile), alors que la **Chain of Responsibility** délègue de proche en proche (en ligne).

## Conclusion

Même sans toujours mettre un nom dessus, on croise le *Chain of Responsibility* très souvent en développement. C'est exactement le principe utilisé par les **middlewares** d'une API web (authentification, CORS, protection anti brute-force, cache, logs) dans des frameworks comme Express.js, Spring Security ou Symfony. L'essentiel reste de l'introduire au bon moment : inutile de s'encombrer de cinq classes pour deux `if`, mais dès que les règles et les cas particuliers s'empilent, c'est un outil redoutable pour garder un code lisible et facile à faire évoluer.

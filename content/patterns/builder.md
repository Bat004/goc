---

id: builder
number: 3
symbol: Bu
name: Builder
name_fr: Monteur
aliases: [Monteur, Patron Monteur]
family: creational
scope: [object]
intent: "Assembler un objet complexe étape par étape, avec le même processus de construction."
authors: [lord-darill]
updated: 2026-12-03
status: published
related:
  - { id: abstract-factory }
  - { id: singleton }
  - { id: composite }
source: https://refactoring.guru/fr/design-patterns/builder
---

> **Mon modeste article de vulgarisation de l'un des meilleurs patron de création !** ...

> Édité par *Lord Darill* ^^...

## Problème

Imaginons ensemble cette scène : Thomas (le mec chill... je précise parce que j'en connais beaucoup de Thomas xD) entre dans un magasin d'informatique, va voir un vendeur et lui dit : *« Bonjour, je veux un PC HP, de couleur noire. »* Donc le vendeur note sa commande et en quelques minutes il est tout content car il a son PC tout neuf ^^ ... Simple, rapide et efficace !

Bon maintenant, on va suivre Thomas (le gamer fou... Oui y'en a beacoup non ? :p). Eh bien, ce Thomas, c'est un gamer, très très exigeant... lui quand il veut un PC il pense à une vraie machine de guerre sur mesure. Alors il arrive devant le même vendeur et il commence par réciter sa liste de caractéritiques pour son PC : *« Alors, je veux un disque dur de 1 To, un SSD ultra-rapide, un système de refroidissement liquide, 64 Go de RAM (oui il est riche xD), une carte graphique NVDIA, un boîtier vitré, un écran OLED… »*

Ok, on est d'accord que au bout de la dixième caractéristique, le vendeur est à la limite du burn-out (pauvre de lui...). Non seulement la commande est interminable à noter d'un seul bloc, mais les risques de se tromper augmentent : s'il mélange des caractériqtiques ou se trompe pendant qu'il note la commande, on se retrouve avec un PC incohérent avec le besoin du client ou juste carrément inutilisable. Si tous les clients exigeants faisaient ça, ce serait le "Absolute chaos !".

En programmation (plus précisement en POO), ce cauchemar porte un nom : **le constructeur surchargé**, c'est tout simplement le fait de vouloir construire un élément (objet) complexe en précisant d'un coup touuuutes ces caractéristiques(paramètres).

## Solution

Pour régler ce problème le magasin va se réorganiser en exploitant le "builder pattern"...

:::analogie
**Étape A : Un atelier et un monteur (Builder)**

Au lieu de passer une lonnngue commande interminable, on passe à l'atelier devant un **monteur spécialisé** (le **Builder**).

* Le monteur commence par poser un boîtier presque vide sur sa table ;

* Au lieu de tout commander d'un seul bloc, on ne se concentre que sur les éléments qui nous intéressent. Plus concrètement on va devant le rayon stockage : le monteur qui nous suit, installe un disque SSD dans le boîtier exactement comme on l'a demandé... On passe ensuite au rayon clavier : il ajoute le modèle mécanique en AZERTY qu'on a choisi, et garde toujours le PC sous la main. Donc si par exemple on ne veux pas de lecteur CD ni de LED il nous suffit simplement de ne pas aller aux rayons qui les servent.

* On construit vraiment les blocs pas à pas et dès qu'on est sûr d'avoir terminé, le monteur va finaliser le montage de notre PC parfait ;

En résumé cette fois on passe d'une description longue et indigeste à une **construction progressive, courte et précise**.

**Étape B : Un chef d'orchestre (Director)**

Ok, on a libéré le vendeur qui portait le poids du monde entier ^^, le magasin tourne bien. Mais on veut chouchouter les clients encore plus. Et puis, on se rend compte que les gamers français demandent presque toujours la même base : une carte mère spécifique, un refroidissement liquide, un clavier AZERTY et un écran haute résolution — tous ces éléments montés dans un ordre très précis (parce que fixer le refroidissement liquide avant la carte mère, c'est un peu comme poser le steak sur le plateau, mettre le pain au milieu et reposer un steak par-dessus... quoique, le concept mérite d'être déposé :p).

Plutôt que de forcer chaque client français à refaire le tour de tous les rayons, le magasin nomme un responsable : **le Director** (le Directeur).

* Le **Director** connaît les recettes par cœur. Il sait **quelles étapes demander au Builder, et dans quel ordre exact** pour obtenir un type de PC précis.

* Donc, désormais, quand un gamer français arrive, il ne va même plus voir le monteur : il va directement voir le Director qui sait comment construire le PC qu'il lui faut. Le Director pilote alors le Builder en coulisses et le guide pas à pas pour enfin livrer le PC tout neuf prêt à l'emploi.

:::

## Structure

```mermaid
classDiagram
  accTitle: Structure du pattern Builder appliqué au montage d'un PC
  accDescr: Le Client passe par le Director ou directement par le PCBuilder pour assembler étape par étape un objet PC final.
  class Client
  class Director {
    +construirePackGamerFrance(builder: PCBuilder) PC
  }
  class PCBuilder {
    -stockage: string
    -ram: string
    -clavier: string
    +ajouterStockage(typeStockage) PCBuilder
    +ajouterRAM(quantiteRam) PCBuilder
    +ajouterClavier(typeClavier) PCBuilder
    +construire() PC
  }
  class PC {
    +stockage: string
    +ram: string
    +clavier: string
  }
  Client --> Director : utilise
  Client --> PCBuilder : configure
  Director --> PCBuilder : pilote les étapes
  PCBuilder ..> PC : construit
```

## Code

Pour voir à quel point cette méthode peut nous sauver la vie en tant que dev, regardons à quoi ressemble la commande d'un PC dans le code (ici en JavaScript, mais le principe est identique en TypeScript, Java, C# ou Python).

### Avant le Builder

Sans le builder pattern, on est obligé de tout envoyer d'un coup dans un ordre strict. Si on ne veux pas d'une option, on dois quand même écrire `null` ou `false` pour signifier clairement qu'on n'en veut pas. Conséquences : long, illisible, affreux, oui on peut rajouter pas mal d'adjectifs négatifs ^^...

```js
const monPC = new PC("Noir", "1 To", "SSD", "2 To RAM", true, false, null, "AZERTY", false, "Intel AMMD", null, null);

```

### Avec le Builder

Avec notre monteur, on part d'une base et on ajoute uniquement ce qu'on veut, étape par étape :

```js
const monPC = new PCBuilder()
    .ajouterStockage("1 To SSD")
    .ajouterRAM("2 To")
    .ajouterRefroidissement("Watercooling")
    .ajouterClavier("AZERTY")
    .construire();

```

La création de l'objet se laisse lire dans le code très facilement.. et les étapes apparaissent avec clarté.

### Comment on organise tout ça en vrai ?

Je préfère faire une petite explication de quelques termes techniques propres à la Programmation Orientée Objet (pour que ma frangine que je forcerais certainement à lire mon article puisse tout comprendre sans problème :p )...

* **`class` (une classe)** : c'est simplement le plan de fabrication une sorte de fiche technique...

* **`new` (nouveau)** : c'est l'action de fabriquer un vrai objet à partir du plan qu'on a défini...

* **`return this`** : c'est le secret du Builder. À la fin de chaque étape de constructeur, le monteur nous montre l'état actuel de ce qu'il monte pour qu'on puisses enchainer avec l'étape suivante (`.étape1().étape2()`).

```js group="exemple" title="PCBuilder.js"
// 1. Le plan de fabrication principal de notre PC
class PC {
    constructor(monteur) {
        this.stockage = monteur.stockage;
        this.ram = monteur.ram;
        this.clavier = monteur.clavier;
    }
}

// 2. Le Builder (notre technicien d'atelier)
class PCBuilder {
    constructor() {
        // On pose le boîtier vide avec des valeurs par défaut
        this.stockage = "256 Go";
        this.ram = "8 Go";
        this.clavier = "Standard";
    }

    ajouterStockage(typeStockage) {
        this.stockage = typeStockage;
        return this; // Le technicien garde le PC sur sa table pour l'étape suivante
    }

    ajouterRAM(quantiteRam) {
        this.ram = quantiteRam;
        return this;
    }

    ajouterClavier(typeClavier) {
        this.clavier = typeClavier;
        return this;
    }

    construire() {
        // Toutes les étapes sont finies : on emballe et on livre le vrai PC !
        return new PC(this);
    }
}

// 3. Le Director (le responsable qui connaît la recette " PC pour Gamers Français")
class Director {
    construirePackGamerFrance(builder) {
        return builder
            .ajouterClavier("AZERTY")
            .ajouterStockage("1 To SSD")
            .ajouterRAM("64 Go")
            .construire();
    }
}

// --- COMMENT ON L'UTILISE ENSUITE ---
const leTechnicien = new PCBuilder();
const leDirecteur = new Director();

// Le client demande juste le pack tout prêt au directeur :
const pcGamerPret = leDirecteur.construirePackGamerFrance(leTechnicien);
```

```ts group="exemple" title="PCBuilder.ts"
class PC {
  stockage: string;
  ram: string;
  clavier: string;

  constructor(monteur: PCBuilder) {
    this.stockage = monteur.stockage;
    this.ram = monteur.ram;
    this.clavier = monteur.clavier;
  }
}

class PCBuilder {
  stockage = "256 Go";
  ram = "8 Go";
  clavier = "Standard";

  ajouterStockage(typeStockage: string): this {
    this.stockage = typeStockage;
    return this;
  }

  ajouterRAM(quantiteRam: string): this {
    this.ram = quantiteRam;
    return this;
  }

  ajouterClavier(typeClavier: string): this {
    this.clavier = typeClavier;
    return this;
  }

  construire(): PC {
    return new PC(this);
  }
}

class Director {
  construirePackGamerFrance(builder: PCBuilder): PC {
    return builder
      .ajouterClavier("AZERTY")
      .ajouterStockage("1 To SSD")
      .ajouterRAM("64 Go")
      .construire();
  }
}

const leTechnicien = new PCBuilder();
const leDirecteur = new Director();
const pcGamerPret = leDirecteur.construirePackGamerFrance(leTechnicien);
```

```java group="exemple" title="PCBuilder.java"
class PC {
    String stockage;
    String ram;
    String clavier;

    PC(PCBuilder monteur) {
        this.stockage = monteur.stockage;
        this.ram = monteur.ram;
        this.clavier = monteur.clavier;
    }
}

class PCBuilder {
    String stockage = "256 Go";
    String ram = "8 Go";
    String clavier = "Standard";

    public PCBuilder ajouterStockage(String typeStockage) {
        this.stockage = typeStockage;
        return this;
    }

    public PCBuilder ajouterRAM(String quantiteRam) {
        this.ram = quantiteRam;
        return this;
    }

    public PCBuilder ajouterClavier(String typeClavier) {
        this.clavier = typeClavier;
        return this;
    }

    public PC construire() {
        return new PC(this);
    }
}

class Director {
    public PC construirePackGamerFrance(PCBuilder builder) {
        return builder
            .ajouterClavier("AZERTY")
            .ajouterStockage("1 To SSD")
            .ajouterRAM("64 Go")
            .construire();
    }
}

PCBuilder leTechnicien = new PCBuilder();
Director leDirecteur = new Director();
PC pcGamerPret = leDirecteur.construirePackGamerFrance(leTechnicien);
```

```csharp group="exemple" title="PCBuilder.cs"
public class PC {
    public string Stockage { get; }
    public string Ram { get; }
    public string Clavier { get; }

    public PC(PCBuilder monteur) {
        Stockage = monteur.Stockage;
        Ram = monteur.Ram;
        Clavier = monteur.Clavier;
    }
}

public class PCBuilder {
    public string Stockage { get; private set; } = "256 Go";
    public string Ram { get; private set; } = "8 Go";
    public string Clavier { get; private set; } = "Standard";

    public PCBuilder AjouterStockage(string typeStockage) {
        Stockage = typeStockage;
        return this;
    }

    public PCBuilder AjouterRAM(string quantiteRam) {
        Ram = quantiteRam;
        return this;
    }

    public PCBuilder AjouterClavier(string typeClavier) {
        Clavier = typeClavier;
        return this;
    }

    public PC Construire() => new PC(this);
}

public class Director {
    public PC ConstruirePackGamerFrance(PCBuilder builder) {
        return builder
            .AjouterClavier("AZERTY")
            .AjouterStockage("1 To SSD")
            .AjouterRAM("64 Go")
            .Construire();
    }
}

var leTechnicien = new PCBuilder();
var leDirecteur = new Director();
PC pcGamerPret = leDirecteur.ConstruirePackGamerFrance(leTechnicien);
```

```python group="exemple" title="pc_builder.py"
class PC:
    def __init__(self, monteur: "PCBuilder"):
        self.stockage = monteur.stockage
        self.ram = monteur.ram
        self.clavier = monteur.clavier


class PCBuilder:
    def __init__(self):
        self.stockage = "256 Go"
        self.ram = "8 Go"
        self.clavier = "Standard"

    def ajouter_stockage(self, type_stockage: str) -> "PCBuilder":
        self.stockage = type_stockage
        return self

    def ajouter_ram(self, quantite_ram: str) -> "PCBuilder":
        self.ram = quantite_ram
        return self

    def ajouter_clavier(self, type_clavier: str) -> "PCBuilder":
        self.clavier = type_clavier
        return self

    def construire(self) -> PC:
        return PC(self)


class Director:
    def construire_pack_gamer_france(self, builder: PCBuilder) -> PC:
        return (
            builder
            .ajouter_clavier("AZERTY")
            .ajouter_stockage("1 To SSD")
            .ajouter_ram("64 Go")
            .construire()
        )

le_technicien = PCBuilder()
le_directeur = Director()
pc_gamer_pret = le_directeur.construire_pack_gamer_france(le_technicien)
```

## Quand l'utiliser

* Quand un objet possède beaucoup de paramètres optionnels et que le constructeur commence à ressembler à une liste interminable...

* Quand l'assemblage de l'objet demande plusieurs étapes précises dans un ordre bien défini (comme monter la carte mère avant le refroidissement liquide).

* Quand on veut réutiliser exactement le même processus de construction pour fabriquer différentes variantes d'un produit (un PC Gamer France, un PC Bureautique, ou même générer uniquement la notice de montage).

* Quand on veut éviter de manipuler un objet « à moitié fini » tant que toutes ses pièces ne sont pas prêtes.

## Avantages et limites

:::avantages

* **Un code plus clair :** Oui,il n'y a plus besoin de compter les virgules ou de deviner ce que signifie de 5ème `true` xD. Chaque étape devient explicite.

* **Pas d'objet « à moitié fini » :** Tant que la méthode finale`.construire()` n'est pas appelée, le PC n'existe pas dans le programme. Impossible de se retrouver avec un ordinateur avec des éléments manquants au beau milieu du code.

* **Des recettes réutilisables :** grâce au *Director*, on peux lancer la même suite d'étapes avec des monteurs différents (par exemple, un monteur qui fabrique le vrai PC et un autre monteur qui génère uniquement la manuel d'utilisation du PC).

* **Respect du principe de responsabilité unique (SRP) :** le code d'assemblage complexe est isolé de la logique métier de l'objet final.

:::

:::limites

* **Plus de code à écrire au départ :** Eh oui, il faut créer une classe `Builder` (et parfois un `Director`) en plus de la classe principale.

* **Inutile pour les cas simples :** Si on code l'application pour le Thomas *chill* qui lui veut juste renseigner la marque et la couleur de son PC, créer un Builder c'est un peu comme utiliser un semi-remorque pour transporter une baguette de pain.

:::

## Couplage avec d'autres pattern

Dans le catalogue du *Gang of Four*, le Builder s'intègre très bien avec plusieurs autres patrons de conception :

* **Avec le pattern [[Singleton]] :** dans un programme, on n'a souvent besoin que d'un seul *Director* (un seul responsable de magasin qui connaît les recettes officielles). On code donc très souvent le Director en *Singleton* pour garantir qu'il n'en existe qu'un seul exemplaire.

* **Avec l'[[Abstract Factory]] :** les deux sont souvent confondus, mais ils se complètent. L'*Abstract Factory* sert par exemple à fournir des familles de pièces garanties compatibles entre elles. Le *Builder*, lui, peut utiliser cette fabrique pour récupérer les bonnes pièces et les assembler étape par étape.

* **Avec le pattern [[Composite]] :** le *Composite* permet de créer des structures en arbre (un objet qui contient d'autres objets, qui en contiennent d'autres). Le *Builder* est idéal pour construire ces arbres complexes pas à pas — par exemple, pour assembler un « Setup complet » composé d'un bureau, qui contient un PC, qui contient une carte mère, qui contient la RAM.

## Sources et références

* **Ouvrage fondateur (Gang of Four) :** Gamma, E., Helm, R., Johnson, R., & Vlissides, J. (1994). *Design Patterns: Elements of Reusable Object-Oriented Software*. Addison-Wesley.

* **Documentation vulgarisée et schémas UML :** [Refactoring Guru — Le patron Monteur (Builder)](https://refactoring.guru/fr/design-patterns/builder)

* **Catalogue complet des patrons GoF :** [GeeksforGeeks — Gang of Four (GoF) Design Patterns](https://www.geeksforgeeks.org/system-design/gang-of-four-gof-design-patterns/)

* **Approche pédagogique et exemples en JavaScript :** [Patterns.dev — Builder Pattern](https://www.patterns.dev/vanilla/builder-pattern/)

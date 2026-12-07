---
id: singleton
number: 5
symbol: Si
name: Singleton
name_fr: Singleton
aliases: []
family: creational
scope: [object]
intent: "Garantir une seule instance et un point d'accès global à celle-ci."
authors: [hong-zhong-le]
updated: 2026-12-06
status: published
related:
  - { id: facade }
source: https://refactoring.guru/fr/design-patterns/singleton
---

## Problème

Dans une application, certaines ressources ou instances sont très volumineuses ou coûteuses à créer (par exemple une ressource occupant 1 Go en RAM, une connexion à une base de données ou un client d'API HTTP).

Si chaque partie du programme instancie sa propre copie à chaque fois qu'elle en a besoin, la mémoire vive est rapidement saturée — un peu comme si vous achetiez une nouvelle clé à chaque fois que vous rentrez ou sortez de chez vous. Il faut donc un moyen d'empêcher la multiplication de ces instances tout en gardant un accès simple depuis n'importe où dans le code.

## Solution

Le pattern Singleton garantit qu'une classe ne possède **qu'une seule instance** partagée par tout le programme et fournit un **point d'accès global** pour la récupérer.

Pour y parvenir, on rend le constructeur `private` (impossible d'appeler `new` depuis l'extérieur), on stocke l'unique instance dans un attribut `private static`, et on expose une méthode `public static getInstance()` qui crée l'instance au premier appel puis renvoie toujours la même.

:::analogie
Imaginez un stand qui vend des glaces à la vanille, à la fraise et à la mangue. Si vous achetez une machine dédiée pour chaque parfum, votre stand (la RAM) sera vite débordé. Avec un Singleton, vous n'avez qu'une seule machine à glaces capable de servir tous les parfums : elle n'est allumée qu'une seule fois et tout le monde utilise la même.
:::

## Structure

```mermaid
classDiagram
  accTitle: Structure du pattern Singleton
  accDescr: Diagramme de classes montrant un client qui récupère l'instance unique d'une classe MachineAGlaces via la méthode statique getInstance.
  class Client
  class MachineAGlaces {
    -instance : MachineAGlaces$
    -MachineAGlaces()
    +getInstance()$ MachineAGlaces
    +servirGlace(parfum : String) void
  }
  Client --> MachineAGlaces : utilise
```

## Code

```ts group="exemple" title="MachineAGlaces.ts" {2,4,6-11}
export class MachineAGlaces {
  private static instance: MachineAGlaces | null = null;

  private constructor() {}

  public static getInstance(): MachineAGlaces {
    if (MachineAGlaces.instance === null) {
      MachineAGlaces.instance = new MachineAGlaces();
    }
    return MachineAGlaces.instance;
  }

  public servirGlace(parfum: string): void {
    console.log(`Voici une glace à : ${parfum}`);
  }
}
```

```java group="exemple" title="MachineAGlaces.java" {2,4-6,8-13}
public class MachineAGlaces {
    private static MachineAGlaces instance;

    private MachineAGlaces() {
        System.out.println("Machine à glaces allumée (1 seule fois !)");
    }

    public static MachineAGlaces getInstance() {
        if (instance == null) {
            instance = new MachineAGlaces();
        }
        return instance;
    }

    public void servirGlace(String parfum) {
        System.out.println("Voici une glace à : " + parfum);
    }
}
```

```cs group="exemple" title="MachineAGlaces.cs" {3,5,7-14}
public class MachineAGlaces
{
  private static MachineAGlaces? _instance;

  private MachineAGlaces() { }

  public static MachineAGlaces GetInstance()
  {
    if (_instance == null)
    {
      _instance = new MachineAGlaces();
    }
    return _instance;
  }

  public void ServirGlace(string parfum)
  {
    Console.WriteLine($"Voici une glace à : {parfum}");
  }
}
```

```python group="exemple" title="machine_a_glaces.py" {2,4-9}
class MachineAGlaces:
    _instance: "MachineAGlaces | None" = None

    def __new__(cls) -> "MachineAGlaces":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def servir_glace(self, parfum: str) -> None:
        print(f"Voici une glace à : {parfum}")
```

## Quand l'utiliser

- Lorsqu'une ressource lourde en mémoire (RAM) ne doit exister qu'en un seul exemplaire partagé par toute l'application.
- Pour centraliser l'accès à une ressource unique comme un pool de connexions à une base de données ou un client HTTP vers une API.

## Avantages et limites

:::avantages
- **Gain de mémoire** : une seule instance est créée et partagée dans tout le programme, évitant de saturer la RAM avec des doublons.
- **Point d'accès global contrôlé** : l'instance est créée uniquement au moment où on en a besoin (*lazy initialization*).
:::

:::limites
- **Peu flexible en cas de variante** : si une partie du programme a besoin d'une version légèrement différente ou seulement d'un sous-ensemble de la ressource, il faut soit modifier la classe, soit recréer une autre instance (on peut alors combiner avec du chargement à la demande ou un [[Proxy]]).
- **Couplage global** : facilite les dépendances cachées et complique parfois l'isolation lors des tests unitaires.
:::

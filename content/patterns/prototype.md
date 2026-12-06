---
id: prototype
number: 4
symbol: Pr
name: Prototype
name_fr: Prototype
aliases: [Clone]
family: creational
scope: [object]
intent: "Créer de nouveaux objets en clonant un exemplaire existant."
intent_highlight: clonant
authors: [hugo-chabod]
updated: 2026-12-06
status: published
related:
  - { id: factory-method }
source: https://refactoring.guru/fr/design-patterns/prototype
---

## Problème

Imaginez que vous devez créer un jeu vidéo. Dans ce jeu, vous devez faire apparaître 200 gobelins dans une grotte. Vous allez donc devoir créer 200 fiches à la main avec, à chaque fois, le gobelin, ses points de vie et son arme. C'est redondant, et si vous souhaitez faire un changement, il faut modifier les 200 fiches à la main ! Le risque d'erreur est élevé.

Mais attention, fabriquer chaque gobelin de zéro prend du temps, parce que le jeu doit aller chercher ses informations et ses images à chaque fois. Multiplié par 200, le chargement devient si long que les joueurs risquent de partir avant la fin.

Pour ceux qui connaissent les fonctions, vous vous dites sûrement : « Une simple fonction suffirait, non ? » C'est justement là que vous touchez à un point sensible. Pour fabriquer un monstre, la fonction, et donc la grotte, doit connaître sa recette. Or, dans votre grotte, il peut y avoir des squelettes, des gobelins, des dragons et bien d'autres monstres ! À chaque nouveau monstre, il faut donc modifier la grotte. Une erreur dans la modification, et tout casse.

## Solution

Arrêtez de fabriquer chaque gobelin de zéro. Vous en fabriquez un seul, une seule fois. C'est l'original. Ensuite, vous lui demandez de se copier lui-même avec une méthode `clone()`.

Le gros avantage, c'est que c'est le gobelin qui sait comment se copier, pas la grotte. La grotte n'a plus besoin de connaître la recette de chaque monstre. Elle prend un original, elle lui dit « copie-toi », et c'est tout ! Gobelin ou dragon, pour elle c'est pareil. Vous voulez ajouter un troll ? Vous fabriquez un troll original, vous le donnez à la grotte, et vous ne touchez à rien dans la grotte.

:::analogie
C'est comme une photocopieuse. Elle ne sait pas écrire un CV ni remplir une facture. Elle copie ce qu'on pose dessus, point. Avec le Prototype, votre grotte devient une photocopieuse à monstres. Vous posez un original dessus, et elle sort autant de copies que vous voulez.
:::

## Structure

La grotte ne parle qu'à l'interface `Prototype`. Elle ne connaît ni le gobelin, ni l'arme.

```mermaid
classDiagram
  accTitle: Structure du pattern Prototype
  accDescr: La grotte ne connaît que l'interface Prototype et sa méthode clone. Le gobelin et l'arme savent se cloner tous les deux, et chaque gobelin contient une arme.
  class Grotte {
    +faireApparaitre(original, nombre)
  }
  class Prototype {
    <<interface>>
    +clone()
  }
  class Gobelin {
    +nom
    +pv
    +arme
    +clone() Gobelin
  }
  class Arme {
    +nom
    +degats
    +clone() Arme
  }
  Grotte --> Prototype : demande une copie
  Prototype <|.. Gobelin
  Prototype <|.. Arme
  Gobelin *-- Arme : contient
```

Remarquez que l'arme sait aussi se cloner. Ça a l'air d'un détail, mais vous allez voir juste après que tout se joue là !

## Code

Voici le même exemple dans quatre langages. La grotte fait apparaître 200 gobelins à partir d'un seul original.

```ts group="exemple" title="Grotte.ts" {17}
interface Prototype<T> {
  clone(): T;
}

class Arme implements Prototype<Arme> {
  constructor(public nom: string, public degats: number) {}

  clone(): Arme {
    return new Arme(this.nom, this.degats);
  }
}

class Gobelin implements Prototype<Gobelin> {
  constructor(public nom: string, public pv: number, public arme: Arme) {}

  clone(): Gobelin {
    return new Gobelin(this.nom, this.pv, this.arme.clone());
  }
}

function faireApparaitre<T>(original: Prototype<T>, nombre: number): T[] {
  return Array.from({ length: nombre }, () => original.clone());
}

const original = new Gobelin("Gobelin", 30, new Arme("Dague", 5));
const gobelins = faireApparaitre(original, 200);

gobelins[0].arme.degats = 50;
console.log(gobelins.length, gobelins[1].arme.degats);
```

```java group="exemple" title="Grotte.java" {34}
import java.util.ArrayList;
import java.util.List;

interface Prototype<T> {
    T clone();
}

class Arme implements Prototype<Arme> {
    String nom;
    int degats;

    Arme(String nom, int degats) {
        this.nom = nom;
        this.degats = degats;
    }

    public Arme clone() {
        return new Arme(nom, degats);
    }
}

class Gobelin implements Prototype<Gobelin> {
    String nom;
    int pv;
    Arme arme;

    Gobelin(String nom, int pv, Arme arme) {
        this.nom = nom;
        this.pv = pv;
        this.arme = arme;
    }

    public Gobelin clone() {
        return new Gobelin(nom, pv, arme.clone());
    }
}

public class Grotte {
    static <T> List<T> faireApparaitre(Prototype<T> original, int nombre) {
        List<T> monstres = new ArrayList<>();
        for (int i = 0; i < nombre; i++) {
            monstres.add(original.clone());
        }
        return monstres;
    }

    public static void main(String[] args) {
        Gobelin original = new Gobelin("Gobelin", 30, new Arme("Dague", 5));
        List<Gobelin> gobelins = faireApparaitre(original, 200);

        gobelins.get(0).arme.degats = 50;
        System.out.println(gobelins.size() + " " + gobelins.get(1).arme.degats);
    }
}
```

```cs group="exemple" title="Grotte.cs" {37}
using System;
using System.Collections.Generic;
using System.Linq;

interface IPrototype<T>
{
    T Clone();
}

class Arme : IPrototype<Arme>
{
    public string Nom;
    public int Degats;

    public Arme(string nom, int degats)
    {
        Nom = nom;
        Degats = degats;
    }

    public Arme Clone() => new Arme(Nom, Degats);
}

class Gobelin : IPrototype<Gobelin>
{
    public string Nom;
    public int Pv;
    public Arme Arme;

    public Gobelin(string nom, int pv, Arme arme)
    {
        Nom = nom;
        Pv = pv;
        Arme = arme;
    }

    public Gobelin Clone() => new Gobelin(Nom, Pv, Arme.Clone());
}

class Grotte
{
    static List<T> FaireApparaitre<T>(IPrototype<T> original, int nombre) =>
        Enumerable.Range(0, nombre).Select(_ => original.Clone()).ToList();

    static void Main()
    {
        var original = new Gobelin("Gobelin", 30, new Arme("Dague", 5));
        var gobelins = FaireApparaitre(original, 200);

        gobelins[0].Arme.Degats = 50;
        Console.WriteLine($"{gobelins.Count} {gobelins[1].Arme.Degats}");
    }
}
```

```python group="exemple" title="grotte.py" {17}
class Arme:
    def __init__(self, nom, degats):
        self.nom = nom
        self.degats = degats

    def clone(self):
        return Arme(self.nom, self.degats)


class Gobelin:
    def __init__(self, nom, pv, arme):
        self.nom = nom
        self.pv = pv
        self.arme = arme

    def clone(self):
        return Gobelin(self.nom, self.pv, self.arme.clone())


def faire_apparaitre(original, nombre):
    return [original.clone() for _ in range(nombre)]


original = Gobelin("Gobelin", 30, Arme("Dague", 5))
gobelins = faire_apparaitre(original, 200)

gobelins[0].arme.degats = 50
print(len(gobelins), gobelins[1].arme.degats)
```

Vos 200 gobelins sont bien là, et quand vous changez l'arme du premier, celle du deuxième ne bouge pas. Chacun a sa propre dague, grâce à la ligne surlignée !

:::attention
Si vous écrivez `this.arme` au lieu de `this.arme.clone()`, la copie ne reçoit pas une nouvelle arme. Elle reçoit seulement le lien vers l'arme de l'original. C'est ce qu'on appelle une copie superficielle. Imaginez un coffre : la fiche du gobelin dit « arme : voir coffre n°1 », et toutes les copies renvoient au même coffre. Vous changez l'arme d'un seul gobelin, et boom, elle change pour tout le monde !
:::

```mermaid
flowchart TB
  accTitle: Le piège du coffre
  accDescr: En copie superficielle, l'original et la copie mènent au même coffre et partagent la même arme. En copie profonde, chacun a son propre coffre.
  subgraph profonde [Copie profonde]
    A2[Original, 30 PV] --> C2[(Coffre n°1 : dague)]
    B2[Copie, 30 PV] --> C3[(Coffre n°2 : dague)]
  end
  subgraph superficielle [Copie superficielle]
    A1[Original, 30 PV] --> C1[(Coffre n°1 : dague)]
    B1[Copie, 30 PV] --> C1
  end
```

Les points de vie, eux, ne posent jamais de problème. Ce sont des nombres, écrits directement sur la fiche, donc toujours vraiment copiés. Seuls les objets rangés dans un coffre, comme l'arme, peuvent être partagés.

## Quand l'utiliser

- Vous devez créer beaucoup d'objets presque identiques, comme les ennemis d'un jeu.
- Fabriquer un objet de zéro coûte cher, parce qu'il faut aller chercher ses données dans une base ou sur un serveur.
- Votre code doit créer des objets sans savoir exactement ce qu'ils sont, comme la grotte qui ne connaît pas les recettes.

Par contre, pour un objet simple et rapide à créer, un `new` suffit largement !

:::a-retenir
Les PV sont écrits sur la fiche, l'arme est rangée dans un coffre. Pour une copie vraiment indépendante, il faut aussi copier ce qu'il y a dans le coffre.
:::

## Avantages et limites

:::avantages
- La recette d'un objet n'est écrite qu'une fois, dans l'original.
- Copier un objet déjà prêt va beaucoup plus vite que tout refabriquer.
- La grotte n'a pas besoin de connaître les monstres. Ajouter un troll ne change rien pour elle.
:::

:::limites
- Avec des objets dans des objets, il faut penser à tout cloner, sinon c'est le piège du coffre.
- Chaque classe doit écrire sa propre méthode `clone()`, et il est facile d'oublier un champ en route.
- Certains objets ne se copient pas, comme une connexion à un serveur.
:::
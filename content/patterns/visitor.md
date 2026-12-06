---
id: visitor
number: 23
symbol: Vi
name: Visitor
name_fr: Visiteur
aliases: []
family: behavioral
scope: [object]
intent: "Ajouter des opérations à une structure d'objets sans modifier leurs classes."
authors: [charlie-roussey]
updated: 2026-11-30
status: published
related:
  - { id: composite }
source: https://refactoring.guru/fr/design-patterns/visitor
---

<!-- Squelette à compléter : suivez content/patterns/_template.md, ajoutez-vous dans authors,
     puis passez status à published. Cette fiche n'apparaît pas dans le build de production. -->

## Problème

Dans un zoo, on a trois animaux : **Lion**, **Éléphant** et **Singe**. Chacun a son rôle de base.

Ensuite, on veut faire plusieurs actions avec eux : les nourrir, les soigner, les prendre en photo.

- **Tout mettre dans les animaux** : `Lion`, `Éléphant` et `Singe` se retrouvent chargés de plein de comportements qui ne sont pas leur rôle de base, et il faut les modifier à chaque nouvelle action.
- **Faire des `if` / `instanceof` partout** : dès qu'on ajoute une action ou un animal, on risque d'oublier un cas.

## Solution

On garde les animaux simples et on sort chaque action dans un **Visitor** (`Nutritionniste`, `Veterinaire`, `Photographe`).

1. L'animal appelle la méthode qui correspond à son type sur le visiteur
2. Le visiteur applique l'action adaptée à cet animal

Ainsi, pour ajouter une nouvelle action (ex. `Dresseur`), on crée juste un nouveau Visitor sans toucher aux animaux.

## Structure

```mermaid
classDiagram
    accTitle: Diagramme de classes du pattern Visiteur sur le zoo
    accDescr: Chaque animal appelle la méthode correspondante de ZooVisitor, implémenté par Nutritionniste, Veterinaire et Photographe.

    class Animal {
        <<interface>>
        accepter(visitor: ZooVisitor) void
    }

    class Lion {
        accepter(visitor: ZooVisitor) void
    }

    class Elephant {
        accepter(visitor: ZooVisitor) void
    }

    class Singe {
        accepter(visitor: ZooVisitor) void
    }

    class ZooVisitor {
        <<interface>>
        visiterLion(lion: Lion) void
        visiterElephant(elephant: Elephant) void
        visiterSinge(singe: Singe) void
    }

    class Nutritionniste {
        visiterLion(lion: Lion) void
        visiterElephant(elephant: Elephant) void
        visiterSinge(singe: Singe) void
    }

    class Veterinaire {
        visiterLion(lion: Lion) void
        visiterElephant(elephant: Elephant) void
        visiterSinge(singe: Singe) void
    }

    class Photographe {
        visiterLion(lion: Lion) void
        visiterElephant(elephant: Elephant) void
        visiterSinge(singe: Singe) void
    }

    Animal <|.. Lion
    Animal <|.. Elephant
    Animal <|.. Singe
    ZooVisitor <|.. Nutritionniste
    ZooVisitor <|.. Veterinaire
    ZooVisitor <|.. Photographe
```

## Code

```java group="exemple"
import java.util.List;

interface ZooVisitor {
    void visiterLion(Lion lion);
    void visiterElephant(Elephant elephant);
    void visiterSinge(Singe singe);
}

interface Animal {
    void accepter(ZooVisitor visitor);
}

class Lion implements Animal {
    @Override
    public void accepter(ZooVisitor visitor) {
        visitor.visiterLion(this);
    }
}

class Elephant implements Animal {
    @Override
    public void accepter(ZooVisitor visitor) {
        visitor.visiterElephant(this);
    }
}

class Singe implements Animal {
    @Override
    public void accepter(ZooVisitor visitor) {
        visitor.visiterSinge(this);
    }
}

class Nutritionniste implements ZooVisitor {
    @Override
    public void visiterLion(Lion lion) {
        System.out.println("Nutritionniste : viande pour le Lion.");
    }
    @Override
    public void visiterElephant(Elephant elephant) {
        System.out.println("Nutritionniste : foin pour l'Éléphant.");
    }
    @Override
    public void visiterSinge(Singe singe) {
        System.out.println("Nutritionniste : banane pour le Singe.");
    }
}

class Veterinaire implements ZooVisitor {
    @Override
    public void visiterLion(Lion lion) {
        System.out.println("Vétérinaire : dents du Lion.");
    }
    @Override
    public void visiterElephant(Elephant elephant) {
        System.out.println("Vétérinaire : trompe de l'Éléphant.");
    }
    @Override
    public void visiterSinge(Singe singe) {
        System.out.println("Vétérinaire : ventre du Singe.");
    }
}

class Photographe implements ZooVisitor {
    @Override
    public void visiterLion(Lion lion) {
        System.out.println("Photographe : zoom sur le Lion.");
    }
    @Override
    public void visiterElephant(Elephant elephant) {
        System.out.println("Photographe : grand angle sur l'Éléphant.");
    }
    @Override
    public void visiterSinge(Singe singe) {
        System.out.println("Photographe : rafale sur le Singe.");
    }
}

public class Main {
    public static void main(String[] args) {
        List<Animal> zoo = List.of(new Lion(), new Elephant(), new Singe());
        List<ZooVisitor> visiteurs = List.of(new Nutritionniste(), new Veterinaire(), new Photographe());

        for (Animal animal : zoo) {
            for (ZooVisitor visiteur : visiteurs) {
                animal.accepter(visiteur);
            }
        }
    }
}
```

## Quand l'utiliser

- Vous avez un ensemble d'objets assez fixe (`Lion`, `Éléphant`, `Singe`) et vous ajoutez souvent de nouvelles actions (`Nutritionniste`, `Vétérinaire`, `Photographe`).
- Vous voulez garder les classes d'objets légères et isoler chaque action dans son propre visiteur.

## Avantages

- Les animaux ne changent pas quand on ajoute un nouveau visiteur.
- Chaque visiteur a un rôle clair et séparé.

## Limites

- Ajouter un nouvel animal oblige à mettre à jour tous les visiteurs existants.
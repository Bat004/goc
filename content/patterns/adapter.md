---
id: adapter
number: 6
symbol: Ad
name: Adapter
name_fr: Adaptateur
aliases: [Wrapper]
family: structural
scope: [class, object]
intent: "Faire dialoguer deux interfaces incompatibles en enveloppant l'objet adapté."
intent_highlight: interfaces incompatibles
authors: [adam-valsan]
updated: 2026-12-03
status: published
related:
  - { id: facade, relation: "simplifie un sous-système entier" }
  - { id: bridge, relation: "prévu dès la conception" }
  - { id: decorator, relation: "conserve la même interface" }
  - { id: strategy }
source: https://refactoring.guru/fr/design-patterns/adapter
---

## Problème

Votre application de musique lit des pistes via une méthode commune : `jouerMusique(fichier)`. Tout fonctionne pour vos fichiers MP3 internes. Puis vous décidez d'intégrer une librairie externe pour lire du FLAC haute définition, mais celle-ci expose une méthode `lancerAudio(fichier)`.

Impossible de modifier la librairie externe sans casser les futures mises à jour, et hors de question de réécrire toute votre application pour renommer un appel.

## Solution

Créer une classe intermédiaire qui implémente l'interface attendue par votre application et enveloppe l'objet externe. Quand l'application appelle `jouerMusique`, l'adaptateur traduit et délègue l'appel à `lancerAudio`.

:::analogie
En voyage aux États-Unis, votre chargeur français à broches rondes ne rentre pas dans les fentes plates de la prise murale. Vous ne modifiez ni le chargeur ni le mur : vous glissez un adaptateur entre les deux.
:::

## Structure

```mermaid
classDiagram
  accTitle: Structure du pattern Adapter
  accDescr: Application utilise l'interface LecteurAudio avec la méthode jouerMusique. FlacAdapter implémente LecteurAudio et enveloppe OutilFlac pour déléguer l'appel vers lancerAudio.
  class Application
  class LecteurAudio {
    <<interface>>
    +jouerMusique(fichier) void
  }
  class FlacAdapter {
    -outil: OutilFlac
    +jouerMusique(fichier) void
  }
  class OutilFlac {
    +lancerAudio(fichier) void
  }
  Application --> LecteurAudio
  LecteurAudio <|.. FlacAdapter
  FlacAdapter o--> OutilFlac
```

L'application ne connaît que son interface `LecteurAudio` et ignore totalement l'existence de `OutilFlac`.

## Code

```ts group="audio" title="FlacAdapter.ts" {11-17}
interface LecteurAudio {
  jouerMusique(fichier: string): void;
}

class OutilFlac {
  lancerAudio(fichier: string): void {
    console.log(`FLAC : ${fichier}`);
  }
}

class FlacAdapter implements LecteurAudio {
  constructor(private readonly outil: OutilFlac) {}

  jouerMusique(fichier: string): void {
    this.outil.lancerAudio(fichier);
  }
}
```

```java group="audio" title="FlacAdapter.java" {11-20}
interface LecteurAudio {
  void jouerMusique(String fichier);
}

class OutilFlac {
  void lancerAudio(String fichier) {
    System.out.println("FLAC : " + fichier);
  }
}

class FlacAdapter implements LecteurAudio {
  private final OutilFlac outil;

  FlacAdapter(OutilFlac outil) { this.outil = outil; }

  @Override
  public void jouerMusique(String fichier) {
    outil.lancerAudio(fichier);
  }
}
```

```cs group="audio" title="FlacAdapter.cs" {11-14}
interface ILecteurAudio
{
    void JouerMusique(string fichier);
}

class OutilFlac
{
    public void LancerAudio(string fichier) => Console.WriteLine($"FLAC : {fichier}");
}

class FlacAdapter(OutilFlac outil) : ILecteurAudio
{
    public void JouerMusique(string fichier) => outil.LancerAudio(fichier);
}
```

```python group="audio" title="flac_adapter.py" {13-18}
from typing import Protocol


class LecteurAudio(Protocol):
    def jouer_musique(self, fichier: str) -> None: ...


class OutilFlac:
    def lancer_audio(self, fichier: str) -> None:
        print(f"FLAC : {fichier}")


class FlacAdapter:
    def __init__(self, outil: OutilFlac) -> None:
        self._outil = outil

    def jouer_musique(self, fichier: str) -> None:
        self._outil.lancer_audio(fichier)
```

À utiliser côté client exactement comme un lecteur natif : `lecteur.jouerMusique("piste.flac")`.

## Quand l'utiliser

- Vous devez intégrer une librairie externe ou une API dont l'interface ne correspond pas à votre code.
- Vous réutilisez un ancien module auquel personne n'ose toucher, mais qui doit s'insérer dans une nouvelle architecture.
- Vous voulez unifier plusieurs fournisseurs différents derrière une seule interface, par exemple avec [[Strategy]] ou [[Decorator]].

:::a-retenir
Dans un langage sans classes (comme le C) ou en style fonctionnel, une simple fonction relais suffit : pas besoin d'un objet adaptateur.
:::

## Avantages et limites

:::avantages
- Isole toute la logique de traduction au même endroit
- Permet de changer de librairie externe sans toucher à l'application
- Respecte le principe ouvert/fermé sur le code existant
  :::

:::limites
- Ajoute des classes et interfaces intermédiaires
- Inutile si vous maîtrisez le code des deux côtés (mieux vaut renommer directement)
- À ne pas confondre avec [[Bridge]], prévu dès la conception, ni [[Facade]], qui simplifie tout un sous-système
  :::
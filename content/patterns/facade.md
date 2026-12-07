---
id: facade
number: 10
symbol: Fa
name: Facade
name_fr: Façade
aliases: [Facade, Façade, facade, façade]
family: structural
scope: [object]
intent: "Cacher un sous-système complexe derrière une interface simple."
authors: [remy-martinot]
updated: 2026-11-30
status: published
related:
  - { id: adapter, relation: "simplifie un sous-système plutôt que de convertir une interface existante" }
source: https://refactoring.guru/fr/design-patterns/facade
---

## Problème

Lorsqu'une application doit exploiter une bibliothèque riche ou un sous-système composé de nombreuses classes spécialisées, le code client doit souvent tout instancier, gérer les dépendances et respecter un ordre précis d'appels.

La logique métier se retrouve alors encombrée de détails techniques externes et fortement couplée à l'implémentation du sous-système. Si la bibliothèque évolue ou est remplacée, les modifications se propagent dans tout le code appelant, ce qui rend la maintenance coûteuse et peu lisible.

## Solution

Le pattern Façade introduit une classe (ou un point d'entrée) qui regroupe et orchestre les appels vers les classes du sous-système derrière quelques méthodes simples et adaptées aux besoins réels du client.

Les classes du sous-système n'ont pas besoin de connaître la façade, et le client reste libre d'y accéder directement s'il a besoin d'un contrôle fin. Pour des besoins proches, on le compare souvent à [[Adapter]], [[Mediator]] ou [[Proxy]].

:::analogie
Préparer un espresso à la main demande de moudre les grains, chauffer l'eau à la bonne température, régler la pression et enchaîner plusieurs étapes. Une machine à café avec un bouton unique « Espresso » joue le rôle de façade : vous appuyez une seule fois et la machine coordonne tout en coulisses. À l'inverse, installer un bras robotisé télécommandé pour ouvrir une bouteille d'eau serait inutile car le geste est déjà simple.
:::

## Structure

```mermaid
classDiagram
  accTitle: Structure du pattern Façade
  accDescr: Diagramme de classes montrant un client communiquant avec une façade qui coordonne plusieurs classes d'un sous-système complexe.
  class Client
  class Facade {
    +operationSimple()
  }
  class SousSystemeA {
    +etapeUn()
  }
  class SousSystemeB {
    +etapeDeux()
  }
  class SousSystemeC {
    +etapeTrois()
  }
  Client --> Facade
  Facade --> SousSystemeA
  Facade --> SousSystemeB
  Facade --> SousSystemeC
```

## Code

```ts group="exemple" title="MediaFacade.ts" {17-23}
class VideoDecoder {
  decode(file: string): string {
    return `decoded(${file})`;
  }
}

class AudioMixer {
  normalize(track: string): string {
    return `audio(${track})`;
  }
}

class VideoRenderer {
  render(stream: string, format: string): void {}
}

export class MediaFacade {
  convert(file: string, format: string): void {
    const raw = new VideoDecoder().decode(file);
    const audio = new AudioMixer().normalize(raw);
    new VideoRenderer().render(audio, format);
  }
}
```

```java group="exemple" title="MediaFacade.java" {17-23}
class VideoDecoder {
  String decode(String file) {
    return "decoded(" + file + ")";
  }
}

class AudioMixer {
  String normalize(String track) {
    return "audio(" + track + ")";
  }
}

class VideoRenderer {
  void render(String stream, String format) {}
}

public class MediaFacade {
  public void convert(String file, String format) {
    String raw = new VideoDecoder().decode(file);
    String audio = new AudioMixer().normalize(raw);
    new VideoRenderer().render(audio, format);
  }
}
```

```cs group="exemple" title="MediaFacade.cs" {16-24}
public class VideoDecoder
{
  public string Decode(string file) => $"decoded({file})";
}

public class AudioMixer
{
  public string Normalize(string track) => $"audio({track})";
}

public class VideoRenderer
{
  public void Render(string stream, string format) { }
}

public class MediaFacade
{
  public void Convert(string file, string format)
  {
    var raw = new VideoDecoder().Decode(file);
    var audio = new AudioMixer().Normalize(raw);
    new VideoRenderer().Render(audio, format);
  }
}
```

```python group="exemple" title="media_facade.py" {13-17}
class VideoDecoder:
    def decode(self, file: str) -> str:
        return f"decoded({file})"

class AudioMixer:
    def normalize(self, track: str) -> str:
        return f"audio({track})"

class VideoRenderer:
    def render(self, stream: str, fmt: str) -> None:
        pass

class MediaFacade:
    def convert(self, file: str, fmt: str) -> None:
        raw = VideoDecoder().decode(file)
        audio = AudioMixer().normalize(raw)
        VideoRenderer().render(audio, fmt)
```

## Quand l'utiliser

- Vous avez besoin d'une interface simple et directe vers un sous-système complexe ou une grosse bibliothèque dont vous n'utilisez qu'une partie des fonctions.

- Vous souhaitez structurer un système en couches en définissant des points d'entrée clairs et en limitant le couplage entre sous-systèmes.

## Avantages et limites

:::avantages
- Isole le code métier de la complexité et des détails internes d'un sous-système ou d'une bibliothèque tierce.
- Réduit le couplage et facilite le remplacement ou la mise à jour d'un sous-système en concentrant les changements dans la façade.
:::

:::limites
- Peut devenir un objet omniscient couplé à trop de classes si l'on y ajoute trop de responsabilités au lieu de créer des façades spécialisées.
- Ajoute une couche d'indirection superflue si le système est déjà simple ou si le client a besoin d'un contrôle fin à chaque étape.
:::
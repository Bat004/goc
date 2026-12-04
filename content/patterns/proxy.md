---
id: proxy
number: 12
symbol: Px
name: Proxy
name_fr: Procuration
aliases: [Surrogate, Procuration, proxy]
family: structural
scope: [object]
intent: "Contrôler l'accès à un objet via un substitut qui a la même interface."
authors: [joshua-rouget]
updated: 2026-12-04
status: published
related:
  - { id: decorator, relation: "même structure, mais ajoute un comportement au lieu de contrôler l'accès" }
  - { id: adapter, relation: "change l'interface de l'objet, alors que le proxy garde exactement la même" }
  - { id: facade, relation: "simplifie un sous-système entier plutôt que de s'interposer devant un seul objet" }
source: https://refactoring.guru/fr/design-patterns/proxy
---

## Problème

Le proxy pattern est un pattern de structure. En français, proxy se traduit par procuration : on peut donc l'appeler pattern de procuration.

Imaginons une classe qui fait le vrai travail, le Sujet, et du code qui l'appelle, l'Action. Parfois, l'Action ne devrait pas appeler le Sujet directement : le Sujet est gourmand en ressources et on n'est pas sûr d'en avoir besoin, il manipule des données importantes qu'il faut vérifier avant, ou il renvoie souvent la même réponse alors qu'il met longtemps à la calculer.

Mettre ces vérifications, ce cache ou ce chargement différé dans le Sujet lui-même encombre son code et mélange la logique métier avec le reste.

## Solution

Le pattern de procuration agit comme son nom l'indique. Le proxy s'interpose entre l'Action et le Sujet : l'Action lui pose la question, et c'est lui qui retourne la réponse du Sujet.

Pour que ça fonctionne sans tout casser, le Sujet et le Proxy doivent avoir exactement la même interface. L'Action doit croire qu'elle parle au Sujet. Le proxy peut alors décider s'il appelle le Sujet, quand il le crée et s'il garde sa réponse de côté, sans jamais changer ce que le Sujet répond.

:::analogie
Pour ne pas reprendre l'exemple de la carte bancaire, retrouvé maintes et maintes fois pendant mes recherches : une personne qui ne peut pas voter physiquement envoie quelqu'un voter à sa place grâce à une procuration. Le mandataire vote à la place du Sujet, mais ne s'écarte pas de son choix : il ne décide pas pour qui voter, il applique simplement ce que le Sujet avait décidé.
:::

## Structure

En reprenant l'exemple du vote, on a :

- une classe qui décide pour qui voter : le Sujet ;
- une classe bureau de vote : l'Action ;
- un proxy, qui vote avec la procuration.

```mermaid
classDiagram
  accTitle: Structure du pattern Proxy
  accDescr: Le bureau de vote dépend de l'interface Votant. Le Sujet et le ProxyVote implémentent tous les deux Votant, et le ProxyVote garde une référence vers le Sujet, qu'il ne crée que si la procuration est valide.
  class BureauDeVote {
    +enregistrerVote(votant)
  }
  class Votant {
    <<interface>>
    +voter() string
  }
  class Sujet {
    +voter() string
  }
  class ProxyVote {
    -sujet : Sujet
    -procurationValide : boolean
    +voter() string
  }
  BureauDeVote --> Votant
  Votant <|.. Sujet
  Votant <|.. ProxyVote
  ProxyVote --> Sujet : délègue
```

## Code

Le bureau de vote attend un `Votant`, sans savoir s'il reçoit le Sujet ou son proxy. Le proxy refuse le vote si la procuration n'est pas valide, et ne crée le Sujet qu'au moment où il en a vraiment besoin.

```ts group="exemple" title="ProxyVote.ts" {16-26}
interface Votant {
  voter(): string;
}

class Sujet implements Votant {
  voter(): string {
    return "Vote pour le candidat A";
  }
}

class ProxyVote implements Votant {
  private sujet: Sujet | null = null; // Pas encore créé pour économiser des ressources

  constructor(private readonly procurationValide: boolean) {}

  voter(): string {
    if (!this.procurationValide) {
      return "Vote refusé";
    }

    if (this.sujet === null) {
      this.sujet = new Sujet();
    }

    return this.sujet.voter();
  }
}

// L'Action (bureau de vote) attend un Votant, sans savoir si c'est le Sujet ou son Proxy
function enregistrerVote(votant: Votant): void {
  console.log(votant.voter());
}

enregistrerVote(new ProxyVote(false)); // "Vote refusé" (Sujet jamais instancié)
enregistrerVote(new ProxyVote(true));  // "Vote pour le candidat A"
```

```java group="exemple" title="ProxyVote.java" {19-29}
interface Votant {
  String voter();
}

class Sujet implements Votant {
  public String voter() {
    return "Vote pour le candidat A";
  }
}

class ProxyVote implements Votant {
  private Sujet sujet = null; // Pas encore créé pour économiser des ressources
  private final boolean procurationValide;

  ProxyVote(boolean procurationValide) {
    this.procurationValide = procurationValide;
  }

  public String voter() {
    if (!procurationValide) {
      return "Vote refusé";
    }

    if (sujet == null) {
      sujet = new Sujet();
    }

    return sujet.voter();
  }
}

public class BureauDeVote {
  // L'Action attend un Votant, sans savoir si c'est le Sujet ou son Proxy
  static void enregistrerVote(Votant votant) {
    System.out.println(votant.voter());
  }

  public static void main(String[] args) {
    enregistrerVote(new ProxyVote(false)); // "Vote refusé" (Sujet jamais instancié)
    enregistrerVote(new ProxyVote(true));  // "Vote pour le candidat A"
  }
}
```

```cs group="exemple" title="ProxyVote.cs" {18-28}
public interface IVotant
{
  string Voter();
}

public class Sujet : IVotant
{
  public string Voter() => "Vote pour le candidat A";
}

public class ProxyVote : IVotant
{
  private Sujet? _sujet; // Pas encore créé pour économiser des ressources
  private readonly bool _procurationValide;

  public ProxyVote(bool procurationValide) => _procurationValide = procurationValide;

  public string Voter()
  {
    if (!_procurationValide)
    {
      return "Vote refusé";
    }

    _sujet ??= new Sujet();

    return _sujet.Voter();
  }
}

public static class BureauDeVote
{
  // L'Action attend un IVotant, sans savoir si c'est le Sujet ou son Proxy
  public static void EnregistrerVote(IVotant votant) => System.Console.WriteLine(votant.Voter());

  public static void Main()
  {
    EnregistrerVote(new ProxyVote(false)); // "Vote refusé" (Sujet jamais instancié)
    EnregistrerVote(new ProxyVote(true));  // "Vote pour le candidat A"
  }
}
```

```python group="exemple" title="proxy_vote.py" {18-25}
from typing import Protocol


class Votant(Protocol):
    def voter(self) -> str: ...


class Sujet:
    def voter(self) -> str:
        return "Vote pour le candidat A"


class ProxyVote:
    def __init__(self, procuration_valide: bool) -> None:
        self._procuration_valide = procuration_valide
        self._sujet: Sujet | None = None  # Pas encore créé pour économiser des ressources

    def voter(self) -> str:
        if not self._procuration_valide:
            return "Vote refusé"

        if self._sujet is None:
            self._sujet = Sujet()

        return self._sujet.voter()


# L'Action (bureau de vote) attend un Votant, sans savoir si c'est le Sujet ou son Proxy
def enregistrer_vote(votant: Votant) -> None:
    print(votant.voter())


enregistrer_vote(ProxyVote(False))  # "Vote refusé" (Sujet jamais instancié)
enregistrer_vote(ProxyVote(True))   # "Vote pour le candidat A"
```

## Quand l'utiliser

- **Le Sujet est gourmand en ressources et on n'est pas sûr de devoir l'appeler.** Le proxy vérifie d'abord les données qu'il reçoit ; si elles ne sont pas valides, le Sujet n'est jamais exécuté, ce qui fait une grosse économie de ressources.
- **Le Sujet manipule des données importantes.** Le proxy sépare la vérification des données de la logique métier du Sujet : le code du Sujet reste léger, et le Sujet comme le proxy restent simples à maintenir.
- **Le Sujet renvoie souvent la même chose.** Si l'appel au Sujet prend beaucoup de temps, le proxy peut garder la réponse en cache : la fois suivante, il renvoie le résultat sans redemander au Sujet, ce qui fait gagner du temps.

## Avantages et limites

:::avantages
- Contrôle l'accès au Sujet (vérification, cache, création différée) sans toucher à son code.
- Le code appelant ne change pas : le proxy a exactement la même interface que le Sujet.
:::

:::limites
- Comme à chaque fois qu'on ajoute une couche entre deux éléments, le proxy ajoute une classe à gérer et à maintenir : un code avec plusieurs proxys peut devenir deux fois plus lourd à gérer.
:::

:::a-retenir
Le proxy pattern s'avère très utile devant des classes qui manipulent des données sensibles, qui contiennent déjà beaucoup de code ou qui sont lourdes à exécuter. En contrepartie, il ajoute de la complexité à un code qui en a peut-être déjà beaucoup.
:::

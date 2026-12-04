---
id: abstract-factory
number: 2
symbol: Af
name: Abstract Factory
name_fr: Fabrique abstraite
aliases: [Kit]
family: creational
scope: [object]
intent: "Produire des familles d'objets cohérents sans nommer leurs classes concrètes."
authors: [clemence-dasse]
updated: 2026-12-03
status: published
related:
  - { id: factory-method }
source: https://refactoring.guru/fr/design-patterns/abstract-factory
---

En développement logiciel, on se retrouve souvent confronté aux mêmes problèmes d’architecture.
C’est face à ce constat que le **Gang of Four (GoF)** documente les **design patterns** (ou *patrons de conception*).
Ces patrons proposent des solutions testées et éprouvées qui peuvent être réutilisées dans nos codes.

On dénombre **23 patrons de conception** classés en trois catégories distinctes :
- les **patrons de création** ;
- les **patrons structurels** ;
- les **patrons comportementaux**.

Dans cet article, nous allons explorer l’un des *design patterns* de création : l’**Abstract Factory** (ou *usine abstraite*).


## Problématique rencontrée

Prenons l’exemple d’un simulateur de restaurant proposant des **menus à trois plats** (entrée, plat, dessert).
Ces plats sont déclinés en plusieurs versions : *100 % viande*, *végétarien* ou *végan*.

Actuellement, **une seule cuisine** prépare tous les plats.
Le serveur doit ainsi vérifier chaque élément individuellement à l'aide de conditions (*« si menu 100 % viande, alors prendre l’assiette d’escargots, sinon prendre la soupe de potiron »*).

![Une cuisine unique avec un chef débordé face aux commandes des trois menus différents, illustrant le risque de confusion et d'erreur](/abstract-factory-pattern/cuisine-unique.webp)

Cette organisation présente **deux risques majeurs** :
- **l'oubli d'une vérification** peut mener au service d'un plat non conforme (comme un bœuf bourguignon à un végétarien) ;
- **l'ajout de nouveaux menus** rendrait le code rapidement illisible et difficile à maintenir.


## La solution apportée

Au lieu d’une cuisine unique, on crée **une cuisine spécialisée par type de menu** (une cuisine viandarde, une cuisine végétarienne, une cuisine végane).
Toutes ces cuisines suivent **le même plan**, elles savent toutes préparer une entrée, un plat et un dessert.
Le serveur n’a plus qu’à se diriger vers la bonne cuisine.

![Trois cuisines spécialisées côte à côte pour les menus viande, végétarien et végan, vers lesquelles le serveur s'oriente directement](/abstract-factory-pattern/cuisines-specialisees.webp)

Cette nouvelle organisation nous permet de nous délester des vérifications.
Et si demain, nous souhaitons ajouter un menu, il suffit d’**ajouter une cuisine spécialisée**.


## Problématique concrète en développement web

En développement web, nous rencontrons souvent la même mécanique.

Imaginons maintenant que nous développons une **interface web disponible dans plusieurs langues**.
L'interface doit afficher à la fois un bouton dans la bonne langue et la date du jour au format attendu par l'utilisateur.
En reprenant notre exemple précédent, les *menus* deviennent alors des **versions linguistiques et régionales** (par exemple une version française et une version anglaise),
et les *plats* deviennent des **éléments localisés** (un bouton d'action traduit, un format de date).

![Comparaison côte à côte de l'interface web en version française avec le bouton Commander et la date JJ/MM/AAAA, et en version anglaise avec Order now et MM/DD/YYYY](/abstract-factory-pattern/site-multilangue.webp)

Voici à quoi ressemblerait le code avant l’utilisation du patron de conception :

```ts group="avant" title="SansPattern.ts"
// Composants concrets existants
class FrenchButton {
    render() {
        console.log("Bouton : Commander");
    }
}

class EnglishButton {
    render() {
        console.log("Button : Order now");
    }
}

class FrenchDateFormatter {
    format(date: Date) {
        console.log(date.toLocaleDateString("fr-FR")); // ex : 02/12/2026
    }
}

class EnglishDateFormatter {
    format(date: Date) {
        console.log(date.toLocaleDateString("en-US")); // ex : 12/02/2026
    }
}

// Code client sans Abstract Factory
function renderPage(lang: "fr" | "en") {
    let button;
    let dateFormatter;

    // 1ère vérification pour le bouton
    if (lang === "fr") {
        button = new FrenchButton();
    } else {
        button = new EnglishButton();
    }

    // 2ème vérification répétée pour le format de date
    if (lang === "fr") {
        dateFormatter = new FrenchDateFormatter();
    } else {
        dateFormatter = new EnglishDateFormatter();
    }

    button.render();
    dateFormatter.format(new Date());
}
```

```php group="avant" title="SansPattern.php"
<?php

// Composants concrets existants
class FrenchButton {
    public function render(): void {
        echo "Bouton : Commander\n";
    }
}

class EnglishButton {
    public function render(): void {
        echo "Button : Order now\n";
    }
}

class FrenchDateFormatter {
    public function format(DateTime $date): void {
        echo $date->format("d/m/Y") . "\n"; // ex : 02/12/2026
    }
}

class EnglishDateFormatter {
    public function format(DateTime $date): void {
        echo $date->format("m/d/Y") . "\n"; // ex : 12/02/2026
    }
}

// Code client sans Abstract Factory
function renderPage(string $lang): void {
    // 1ère vérification pour le bouton
    if ($lang === "fr") {
        $button = new FrenchButton();
    } else {
        $button = new EnglishButton();
    }

    // 2ème vérification répétée pour le format de date
    if ($lang === "fr") {
        $dateFormatter = new FrenchDateFormatter();
    } else {
        $dateFormatter = new EnglishDateFormatter();
    }

    $button->render();
    $dateFormatter->format(new DateTime());
}
```

```java group="avant" title="SansPattern.java"
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

// Composants concrets existants
class FrenchButton {
    public void render() {
        System.out.println("Bouton : Commander");
    }
}

class EnglishButton {
    public void render() {
        System.out.println("Button : Order now");
    }
}

class FrenchDateFormatter {
    public void format(LocalDate date) {
        System.out.println(date.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))); // ex : 02/12/2026
    }
}

class EnglishDateFormatter {
    public void format(LocalDate date) {
        System.out.println(date.format(DateTimeFormatter.ofPattern("MM/dd/yyyy"))); // ex : 12/02/2026
    }
}

// Code client sans Abstract Factory
class PageRenderer {
    public static void renderPage(String lang) {
        // 1ère vérification pour le bouton
        if (lang.equals("fr")) {
            FrenchButton button = new FrenchButton();
            button.render();
        } else {
            EnglishButton button = new EnglishButton();
            button.render();
        }

        // 2ème vérification répétée pour le format de date
        if (lang.equals("fr")) {
            FrenchDateFormatter dateFormatter = new FrenchDateFormatter();
            dateFormatter.format(LocalDate.now());
        } else {
            EnglishDateFormatter dateFormatter = new EnglishDateFormatter();
            dateFormatter.format(LocalDate.now());
        }
    }
}
```

Nous pouvons constater **plusieurs limites** à ce code :
- la **duplication des conditions** `if/else` apparaît dans le code ;
- l'**oubli d'une condition** est vite arrivé ;
- le code est **difficilement adaptable** en cas d'ajout d'une nouvelle langue (comme l'espagnol ou l'allemand).


## Implémentation de l'Abstract Factory

L'**Abstract Factory pattern** garantit qu’un ensemble d’objets liés entre eux (*une famille*) reste toujours cohérent,
en regroupant plusieurs méthodes de création derrière **une seule interface**.

Ce patron s'appuie sur **quatre rôles bien distincts** :

### 1. Les produits abstraits (`Button`, `DateFormatter`)
Il s'agit d'**interfaces** qui définissent ce que chaque composant doit savoir faire, le *contrat à respecter*.

```ts group="produits-abstraits" title="ProduitsAbstraits.ts"
// 1. Produits Abstraits (les contrats)
interface Button {
    render(): void;
}

interface DateFormatter {
    format(date: Date): void;
}
```

```php group="produits-abstraits" title="ProduitsAbstraits.php"
<?php

// 1. Produits Abstraits (les contrats)
interface Button {
    public function render(): void;
}

interface DateFormatter {
    public function format(DateTime $date): void;
}
```

```java group="produits-abstraits" title="ProduitsAbstraits.java"
import java.time.LocalDate;

// 1. Produits Abstraits (les contrats)
interface Button {
    void render();
}

interface DateFormatter {
    void format(LocalDate date);
}
```

### 2. Les produits concrets (`FrenchButton`, `EnglishButton`, `FrenchDateFormatter`, `EnglishDateFormatter`)
Ce sont les **véritables déclinaisons** des interfaces, codées pour chaque variante (ici les langues).

```ts group="produits-concrets" title="ProduitsConcrets.ts"
// 2. Produits Concrets (les variantes par langue)
class FrenchButton implements Button {
    render() {
        console.log("Bouton : Commander");
    }
}

class EnglishButton implements Button {
    render() {
        console.log("Button : Order now");
    }
}

class FrenchDateFormatter implements DateFormatter {
    format(date: Date) {
        console.log(date.toLocaleDateString("fr-FR")); // ex : 02/12/2026
    }
}

class EnglishDateFormatter implements DateFormatter {
    format(date: Date) {
        console.log(date.toLocaleDateString("en-US")); // ex : 12/02/2026
    }
}
```

```php group="produits-concrets" title="ProduitsConcrets.php"
<?php

// 2. Produits Concrets (les variantes par langue)
class FrenchButton implements Button {
    public function render(): void {
        echo "Bouton : Commander\n";
    }
}

class EnglishButton implements Button {
    public function render(): void {
        echo "Button : Order now\n";
    }
}

class FrenchDateFormatter implements DateFormatter {
    public function format(DateTime $date): void {
        echo $date->format("d/m/Y") . "\n"; // ex : 02/12/2026
    }
}

class EnglishDateFormatter implements DateFormatter {
    public function format(DateTime $date): void {
        echo $date->format("m/d/Y") . "\n"; // ex : 12/02/2026
    }
}
```

```java group="produits-concrets" title="ProduitsConcrets.java"
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;

// 2. Produits Concrets (les variantes par langue)
class FrenchButton implements Button {
    @Override
    public void render() {
        System.out.println("Bouton : Commander");
    }
}

class EnglishButton implements Button {
    @Override
    public void render() {
        System.out.println("Button : Order now");
    }
}

class FrenchDateFormatter implements DateFormatter {
    @Override
    public void format(LocalDate date) {
        System.out.println(date.format(DateTimeFormatter.ofPattern("dd/MM/yyyy"))); // ex : 02/12/2026
    }
}

class EnglishDateFormatter implements DateFormatter {
    @Override
    public void format(LocalDate date) {
        System.out.println(date.format(DateTimeFormatter.ofPattern("MM/dd/yyyy"))); // ex : 12/02/2026
    }
}
```

### 3. L'usine abstraite (`LocalizationFactory`)
C'est le **contrat global** que chaque usine doit respecter (savoir fabriquer un bouton et un formateur de date).

```ts group="usine-abstraite" title="LocalizationFactory.ts"
// 3. Usine Abstraite (le plan d'usine)
interface LocalizationFactory {
    createButton(): Button;
    createDateFormatter(): DateFormatter;
}
```

```php group="usine-abstraite" title="LocalizationFactory.php"
<?php

// 3. Usine Abstraite (le plan d'usine)
interface LocalizationFactory {
    public function createButton(): Button;
    public function createDateFormatter(): DateFormatter;
}
```

```java group="usine-abstraite" title="LocalizationFactory.java"
// 3. Usine Abstraite (le plan d'usine)
interface LocalizationFactory {
    Button createButton();
    DateFormatter createDateFormatter();
}
```

### 4. Les usines concrètes (`FrenchFactory`, `EnglishFactory`)
Ce sont les **usines spécialisées** qui ne produisent que des composants d'une même variante.

```ts group="usines-concretes" title="UsinesConcretes.ts"
// 4. Usines Concrètes (les usines spécialisées)
class FrenchFactory implements LocalizationFactory {
    createButton(): Button {
        return new FrenchButton();
    }
    createDateFormatter(): DateFormatter {
        return new FrenchDateFormatter();
    }
}

class EnglishFactory implements LocalizationFactory {
    createButton(): Button {
        return new EnglishButton();
    }
    createDateFormatter(): DateFormatter {
        return new EnglishDateFormatter();
    }
}
```

```php group="usines-concretes" title="UsinesConcretes.php"
<?php

// 4. Usines Concrètes (les usines spécialisées)
class FrenchFactory implements LocalizationFactory {
    public function createButton(): Button {
        return new FrenchButton();
    }
    public function createDateFormatter(): DateFormatter {
        return new FrenchDateFormatter();
    }
}

class EnglishFactory implements LocalizationFactory {
    public function createButton(): Button {
        return new EnglishButton();
    }
    public function createDateFormatter(): DateFormatter {
        return new EnglishDateFormatter();
    }
}
```

```java group="usines-concretes" title="UsinesConcretes.java"
// 4. Usines Concrètes (les usines spécialisées)
class FrenchFactory implements LocalizationFactory {
    @Override
    public Button createButton() {
        return new FrenchButton();
    }

    @Override
    public DateFormatter createDateFormatter() {
        return new FrenchDateFormatter();
    }
}

class EnglishFactory implements LocalizationFactory {
    @Override
    public Button createButton() {
        return new EnglishButton();
    }

    @Override
    public DateFormatter createDateFormatter() {
        return new EnglishDateFormatter();
    }
}
```

### L'utilisation dans le code client
Il n'a besoin de connaître que **l'interface de l'usine abstraite**.
La vérification de la variante sélectionnée intervient **une unique fois** pour déterminer quelle usine concrète utiliser.

```ts group="client" title="Client.ts"
function renderPage(factory: LocalizationFactory) {
    const button = factory.createButton();
    const dateFormatter = factory.createDateFormatter();

    button.render();
    dateFormatter.format(new Date());
}

// Initialisation au démarrage : un seul "if" dans toute l'application
const userLang: "fr" | "en" = "fr";
const factory: LocalizationFactory =
    userLang === "fr" ? new FrenchFactory() : new EnglishFactory();

renderPage(factory);
```

```php group="client" title="Client.php"
<?php

function renderPage(LocalizationFactory $factory): void {
    $button = $factory->createButton();
    $dateFormatter = $factory->createDateFormatter();

    $button->render();
    $dateFormatter->format(new DateTime());
}

// Initialisation au démarrage : un seul "if" dans toute l'application
$userLang = "fr";
$factory = ($userLang === "fr") ? new FrenchFactory() : new EnglishFactory();

renderPage($factory);
```

```java group="client" title="Main.java"
import java.time.LocalDate;

public class Main {
    public static void renderPage(LocalizationFactory factory) {
        Button button = factory.createButton();
        DateFormatter dateFormatter = factory.createDateFormatter();

        button.render();
        dateFormatter.format(LocalDate.now());
    }

    public static void main(String[] args) {
        // Initialisation au démarrage : un seul "if" dans toute l'application
        String userLang = "fr";
        LocalizationFactory factory = userLang.equals("fr")
            ? new FrenchFactory()
            : new EnglishFactory();

        renderPage(factory);
    }
}
```

Voici le diagramme de ce patron de conception :

```mermaid
classDiagram
    accTitle: Structure du pattern Abstract Factory appliquée à la localisation
    accDescr: Diagramme de classes montrant l'interface LocalizationFactory implémentée par FrenchFactory et EnglishFactory pour produire les familles cohérentes Button et DateFormatter.
    direction LR

    class LocalizationFactory {
        <<interface>>
        +createButton() Button
        +createDateFormatter() DateFormatter
    }

    class FrenchFactory {
        +createButton() Button
        +createDateFormatter() DateFormatter
    }

    class EnglishFactory {
        +createButton() Button
        +createDateFormatter() DateFormatter
    }

    class Button {
        <<interface>>
        +render() void
    }

    class FrenchButton {
        +render() void
    }

    class EnglishButton {
        +render() void
    }

    class DateFormatter {
        <<interface>>
        +format(date: Date) void
    }

    class FrenchDateFormatter {
        +format(date: Date) void
    }

    class EnglishDateFormatter {
        +format(date: Date) void
    }

    LocalizationFactory <|.. FrenchFactory
    LocalizationFactory <|.. EnglishFactory

    Button <|.. FrenchButton
    Button <|.. EnglishButton

    DateFormatter <|.. FrenchDateFormatter
    DateFormatter <|.. EnglishDateFormatter

    LocalizationFactory ..> Button : crée
    LocalizationFactory ..> DateFormatter : crée

    classDef interfaceStyle fill:#f3e8ff,stroke:#7c3aed,stroke-width:2px,color:#1e1b4b
    classDef factoryStyle fill:#ede9fe,stroke:#6d28d9,stroke-width:1.5px,color:#1e1b4b
    classDef productStyle fill:#f8fafc,stroke:#64748b,stroke-width:1.5px,color:#0f172a

    cssClass "LocalizationFactory,Button,DateFormatter" interfaceStyle
    cssClass "FrenchFactory,EnglishFactory" factoryStyle
    cssClass "FrenchButton,EnglishButton,FrenchDateFormatter,EnglishDateFormatter" productStyle
```

## Quand utiliser ce pattern ?

- Quand l'application comporte **plusieurs familles de composants liés** qui doivent rester cohérents entre eux.
- Quand on veut garantir que les composants des différentes familles **ne seront jamais mélangés**.
- Quand on veut pouvoir **changer de famille de composants** en une seule ligne de code.

Cependant, ce patron est **à éviter** lorsque le code ne possède qu'une unique famille de composants, ou que les composants n'ont pas de contrainte de cohérence.
Dans ce cas, l'utilisation de ce patron serait de la *suringénierie*. Une [[Factory Method]] simple suffirait.

## Avantages et inconvénients

Ajouter une **nouvelle famille de composants** revient seulement à ajouter une nouvelle usine concrète.
Dans notre exemple, il suffirait d'ajouter `SpanishFactory` pour rendre notre application disponible en espagnol.
Le code existant n'est pas touché.

En revanche, ajouter un **nouveau composant** (ex. un formateur de devise `CurrencyFormatter`) implique de modifier le code de l'usine abstraite et chaque usine concrète existante.
C'est le *principal défaut* de ce patron.

## Liens avec les autres patrons

L'**Abstract Factory** est souvent composée de plusieurs [[Factory Method]] internes, une par composant de la famille.

La [[Factory Method]] encapsule la création d'un seul composant derrière une méthode.
L'**Abstract Factory** va plus loin : elle regroupe plusieurs *Factory Method* dans une seule interface, pour produire **une famille complète de composants liés**.

## Conclusion

Lorsque la notion de **famille cohérente** apparaît dans un projet, l'**Abstract Factory pattern** est conçu pour répondre à cette architecture.
Il centralise l'instanciation, élimine les risques de mélange entre composants et facilite l'ajout futur de nouvelles familles.

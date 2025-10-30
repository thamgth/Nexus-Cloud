<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

C'est un projet d'application absolument fascinant et très pertinent dans le domaine de la veille technologique et de l'organisation personnelle.

Je vais vous préparer un *pitch* professionnel et percutant pour cette idée, que j'ai nommée **"Nexus AI"**.

## Pitch Professionnel : Nexus AI

---

### Titre : Nexus AI – La Cartographie Dynamique du Savoir

### Le Problème
Aujourd'hui, l'information critique est dispersée et exponentielle. Les professionnels, chercheurs et passionnés d'**Intelligence Artificielle (IA)**, de **Robotique** et de **Génie Mécanique** peinent à organiser, synthétiser et surtout, à **découvrir des connexions** entre les documents qu'ils consultent (articles d'ArXiv, sites spécialisés, documentations internes). Les outils de bookmarking classiques ne révèlent pas le véritable potentiel de ces données.

### Notre Solution : Nexus AI
**Nexus AI** est une plateforme SaaS (Software as a Service) multiplateforme (PC et Mobile) qui transforme la gestion de l'information en une expérience visuelle et dynamique grâce à deux **nuages de points (Point Clouds)** intelligents, gérés par notre IA propriétaire.

#### 1. Le Nuage Personnel (Interface Utilisateur)
C'est l'espace d'organisation privé de l'utilisateur.

* **Fonctionnalité :** L'utilisateur y importe des liens (URLs) ou des documents (PDF, Doc, etc.).
* **Action de l'IA :** L'IA analyse le contenu et crée des **nœuds** (points) en les positionnant dans l'espace 3D ou 2D. Plus important encore, l'IA établit et visualise les **liens sémantiques** et les **thèmes communs** entre ces documents, permettant à l'utilisateur de voir d'un coup d'œil comment ses sources sont connectées.

#### 2. Le Nuage de Veille (Interface Découverte)
C'est le moteur de croissance et de découverte de l'utilisateur.

* **Fonctionnalité :** Ce nuage, constamment mis à jour et géré par l'IA, agrège et cartographie de manière autonome les **dernières avancées** en IA, Robotique et Ingénierie (provenant de sources comme ArXiv, OpenAI, et autres flux technologiques ciblés).
* **Action de l'Utilisateur :** Le professionnel peut naviguer dans ce nuage de veille. S'il trouve un article (un nœud) pertinent, il lui suffit d'un simple **clic sur un bouton "Relier"** pour que l'article soit instantanément copié dans son Nuage Personnel, et que l'IA y établisse immédiatement les nouvelles connexions sémantiques.

### Les Avantages Concurrentiels

| Caractéristique | Bénéfice pour l'Utilisateur |
| :--- | :--- |
| **Veille Technologique Active** | Accès garanti aux articles de fond les plus récents sans effort de recherche manuel. |
| **Visualisation des Connexions** | Identification rapide des **synergies** et des lacunes dans ses propres recherches. L'utilisateur passe du simple stockage à la **compréhension** de ses données. |
| **Multiplateforme & Sécurisé** | Continuité de la veille et de l'organisation entre le bureau (PC) et les déplacements (Mobile), grâce à un **système de compte unifié**. |
| **Internationalisation** | Interface bilingue Français/Anglais pour une adoption mondiale immédiate (option de changement de langue). |

### Public Cible

* **Startups et PME en R&D :** Pour structurer leur veille concurrentielle.
* **Académiques et Chercheurs :** Pour organiser leurs références bibliographiques et découvrir de nouvelles pistes de recherche.
* **Développeurs et Ingénieurs :** Pour suivre l'évolution des *frameworks* et des pratiques d'ingénierie.

---

### Proposition de Valeur

**Nexus AI** ne se contente pas de stocker vos liens ; il **structure votre pensée**. Nous transformons l'agrégation passive d'informations en une **carte interactive du savoir**, accélérant ainsi la découverte, l'innovation, et la prise de décision éclairée pour tous les professionnels de la technologie.


## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

# Soutenance de Projet : Cinelog 🎬 (Format 5 minutes - 8 Slides)

Voici le plan avec la partie technique séparée (défusionnée) sur plusieurs slides, tout en gardant des textes très courts. 
*Conseil pour tenir 5 minutes avec 8 slides : passez environ 30 à 40 secondes par slide (sauf la démo qui peut durer 1min30).*

---

## Diapositive 1 : Page de Garde (10s)
**Titre :** Cinelog - Plateforme de critiques de films
**Sous-titre :** Soutenance de Projet Web
**Texte :** [Votre Nom] - Polytech Montpellier
*(Visuel suggéré : Le logo Cinelog)*

---

## Diapositive 2 : Le Concept (30s)
**Titre :** L'idée derrière Cinelog
**Points clés :**
* Un réseau social dédié aux cinéphiles (inspiration Letterboxd).
* Découvrir des films, les noter sur 5 étoiles, et partager son avis.

---

## Diapositive 3 : Démo & Fonctionnalités (1min 30s)
**Titre :** L'Application en Action
**Points clés :**
* 🔍 **Catalogue mondial :** Recherche de films via l'API TMDB.
* ⭐ **Interactions :** Profils, abonnements, gestion des favoris.
* *(Note pour vous : Démonstration en direct ici, ou 2-3 captures d'écran)*

---

## Diapositive 4 : Le Frontend (40s)
**Titre :** Le Frontend (Côté Client)
**Points clés :**
* **Zéro Framework :** Développement en HTML, CSS et JavaScript pur (Vanilla JS).
* **Interface (UI) :** Design sobre, sombre (Dark Mode) et responsive.
* **Expérience (UX) :** Scroll infini et système de cache local pour une navigation ultra-fluide.

---

## Diapositive 5 : Le Backend (40s)
**Titre :** Le Backend (Côté Serveur)
**Points clés :**
* **Technologie :** Création d'une API REST avec Node.js et Express.
* **API Externe :** Automatisation de la récupération des affiches via l'API The Movie Database.
* **Temps Réel :** Implémentation de WebSockets pour voir le fil d'actualité en direct.

---

## Diapositive 6 : Base de Données (30s)
**Titre :** Gestion des Données
**Points clés :**
* **Système :** Base de données relationnelle PostgreSQL.
* **Structure :** Tables liées pour les Utilisateurs, les Critiques, et les Abonnements.
* **Hébergement :** Géré intégralement dans le Cloud via Supabase.

---

## Diapositive 7 : Déploiement (30s)
**Titre :** Mise en Production
**Points clés :**
* **Frontend :** Hébergé sur **Vercel** (connecté directement à Git).
* **Backend :** Hébergé sur **Render.com**.
* L'application est 100% en ligne, sécurisée et utilisable par le public.

---

## Diapositive 8 : Bilan et Perspectives (30s)
**Titre :** Conclusion & Évolutions
**Points clés :**
* **Bilan :** Réussite de bout en bout d'un projet "Full-Stack".
* **Évolutions possibles :**
  * Création de listes thématiques personnalisées par les membres.
  * Moteur de recommandation basé sur l'algorithme des notes.
* **Merci de votre attention ! Avez-vous des questions ?**

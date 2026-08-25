# Cinelog - Projet Web

Application web permettant de gérer et de consulter un catalogue de films. Ce projet est conteneurisé avec Docker pour faciliter son déploiement en local.

## Installation et Démarrage

1. **Lancer les conteneurs** (Base de données, Backend, Frontend) :
```bash
docker-compose up -d --build
```

2. **Générer le jeu d'essai** (Création de l'administrateur et ajout de films) :
```bash
docker-compose exec back node src/scripts/seed-admin.js   
docker-compose exec back node src/scripts/seed-movies.js
```

3. **Vérifier l'insertion des données en base** (optionnel) :
```bash
docker-compose exec db psql -U user -d cinelog -c "SELECT COUNT(*) FROM movies; SELECT COUNT(*) FROM users;"
```

## Accès à l'application

Une fois les conteneurs lancés, le projet est accessible aux adresses suivantes :

*   **En local (Frontend) :** [http://localhost](http://localhost)
*   **En local (API Backend) :** [http://localhost:4000/api](http://localhost:4000/api)
*   **Version en ligne (Déployée) :** *https://projet-web-cinelog.vercel.app/index.html*
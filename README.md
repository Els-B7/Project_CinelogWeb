# Cinelog - Projet Web

Application web permettant de gérer et de consulter un catalogue de films. Ce projet est conteneurisé avec Docker pour faciliter son déploiement en local.

## Installation et Démarrage

1. **Lancer les conteneurs** (Base de données, Backend, Frontend) :
```
docker-compose up -d --build
```

2. **Générer le jeu d'essai** (Création de l'administrateur et ajout de films) :
```
docker-compose exec back node src/scripts/seed-admin.js   
docker-compose exec back node src/scripts/seed-movies.js
```

3. **Vérifier l'insertion des données en base** (optionnel) :
```
docker-compose exec db psql -U user -d cinelog -c "SELECT COUNT(*) FROM movies; SELECT COUNT(*) FROM users;"
```

## Accès à l'application

*   **En local (Frontend) :** [https://localhost](https://localhost)
*   **En local (API Backend) :** [https://localhost:4000/api](https://localhost:4000/api)
*   **Version en ligne (Déployée) :** *https://projet-web-cinelog.vercel.app/index.html*
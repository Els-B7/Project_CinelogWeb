require('dotenv').config();
const pool = require('../db');

const TMDB_API_KEY = process.env.TMDB_API_KEY;

async function fetchFromEndpoint(endpoint, pages) {
    const movies = [];
    for (let page = 1; page <= pages; page++) {
        try {
            const res = await fetch(`https://api.themoviedb.org/3/${endpoint}?api_key=${TMDB_API_KEY}&language=fr-FR&page=${page}`);
            const data = await res.json();
            if (!data.results || data.results.length === 0) break;
            movies.push(...data.results);
        } catch (err) {
            console.log(`erreur page ${page} sur ${endpoint}`);
        }
    }
    return movies;
}

async function seedMovies(movies) {
    let inserted = 0;
    for (const movie of movies) {
        // Filtres
        if (/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(movie.title) || 
            movie.adult === true || 
            !movie.poster_path ||
            !movie.overview) {
            continue;
        }

        if (!movie.title) continue;
        
        const poster = movie.poster_path
            ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
            : null;
        
        try {
            await pool.query(`
                INSERT INTO movies (title, year, description, poster_url)
                VALUES ($1, $2, $3, $4)
                ON CONFLICT (title, year) DO NOTHING
            `, [
                movie.title,
                movie.release_date ? parseInt(movie.release_date.split('-')[0]) : null,
                movie.overview,
                poster
            ]);
            inserted++;
        } catch (err) {
            // Silencieux sur erreurs UNIQUE
        }
    }
    return inserted;
}

(async () => {
    try {
        console.log('Chargement films TMDB...\n');
        
        const [popular, toprated, upcoming, nowplaying] = await Promise.all([
            fetchFromEndpoint('movie/popular', 500),
            fetchFromEndpoint('movie/top_rated', 500),
            fetchFromEndpoint('movie/upcoming', 500),
            fetchFromEndpoint('movie/now_playing', 500),
        ]);

        const all = [...popular, ...toprated, ...upcoming, ...nowplaying];
        
        // Dédupliquer par titre (garder la version avec l'année la plus récente)
        const uniqueMap = new Map();
        for (const movie of all) {
            const existing = uniqueMap.get(movie.title);
            if (!existing || (movie.release_date && (!existing.release_date || movie.release_date > existing.release_date))) {
                uniqueMap.set(movie.title, movie);
            }
        }
        const unique = [...uniqueMap.values()];
        console.log(`${all.length} films récupérés, ${unique.length} uniques après dédoublonnage\n`);

        const inserted = await seedMovies(unique);
        console.log(`${inserted} films insérés en base\n`);
        
        process.exit(0);
    } catch (err) {
        console.error('Erreur:', err.message);
        process.exit(1);
    }
})();

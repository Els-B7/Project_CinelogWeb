require('dotenv').config()

const pool = require('../db')
const bcrypt = require('bcrypt')

const TMDB_API_KEY = process.env.TMDB_API_KEY
const PEPPER = process.env.PEPPER || 'mon_pepper_secret'

async function fetchFromEndpoint(endpoint, pages) {
    const movies = []
    for (let page = 1; page <= pages; page++) {
        try {
            const res = await fetch(`https://api.themoviedb.org/3/${endpoint}?api_key=${TMDB_API_KEY}&language=fr-FR&page=${page}`)
            const data = await res.json()
            if (!data.results || data.results.length === 0) break
            movies.push(...data.results)
        } catch (err) {
            console.log(`erreur page ${page} sur ${endpoint}`)
        }
    }
    return movies
}

async function seedAdmin() {
    const hash = await bcrypt.hash('admin1234' + PEPPER, 12)
    await pool.query(`
        INSERT INTO users (username, email, password_hash, role)
        VALUES ('admin', 'admin@cinelog.com', $1, 'admin')
        ON CONFLICT (email) DO NOTHING
    `, [hash])
    console.log('admin créé — email: admin@cinelog.com / mdp: admin1234')
}

async function seedMovies(movies) {
    let inserted = 0
    for (const movie of movies) {
        if (/[가-힣ㄱ-ㅎㅏ-ㅣ]/.test(movie.title) || movie.adult === true || !movie.poster_path ) {
            continue
        }

        if (!movie.title) continue
        const poster = movie.poster_path
            ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
            : null
        try {
            await pool.query(`
                INSERT INTO movies (title, year, director, description, poster_url)
                VALUES ($1, $2, $3, $4, $5)
                ON CONFLICT DO NOTHING
            `, [
                movie.title,
                movie.release_date ? parseInt(movie.release_date.split('-')[0]) : null,
                null,
                movie.overview,
                poster
            ])
            inserted++
        } catch (err) {}
    }
    return inserted
}

async function main() {
    try {
        console.log('démarrage du seed...')
        await seedAdmin()

        const [popular, toprated, upcoming, nowplaying] = await Promise.all([
            fetchFromEndpoint('movie/popular', 500),
            fetchFromEndpoint('movie/top_rated', 500),
            fetchFromEndpoint('movie/upcoming', 500),
            fetchFromEndpoint('movie/now_playing', 500),
        ])

        const all = [...popular, ...toprated, ...upcoming, ...nowplaying]
        console.log(`${all.length} films récupérés au total`)

        const inserted = await seedMovies(all)
        console.log(`${inserted} films insérés en base`)
        process.exit(0)
    } catch (err) {
        console.error('erreur seed:', err)
        process.exit(1)
    }
}

main()   

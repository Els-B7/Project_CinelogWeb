const router = require('express').Router()
const pool = require('../db')
const { authMiddleware, adminMiddleware } = require('../middlewares/auth')

const MOVIE_SELECT = `
    SELECT movies.*,
           ROUND(AVG(reviews.rating)::numeric, 1) as avg_rating,
           COUNT(reviews.id)::int as review_count
    FROM movies
    LEFT JOIN reviews ON reviews.movie_id = movies.id
`

router.get('/', async (req, res) => {
    const { sort, limit = 20, offset = 0 } = req.query
    let order = 'movies.title ASC'
    if (sort === 'year_asc') order = 'movies.year ASC NULLS LAST'
    if (sort === 'year_desc') order = 'movies.year DESC NULLS LAST'
    if (sort === 'popular') order = 'COUNT(reviews.id) DESC, ROUND(AVG(reviews.rating)::numeric, 1) DESC NULLS LAST, movies.year DESC NULLS LAST'

    let where = ''
    if (sort === 'popular') where = `WHERE movies.year IS NOT NULL AND movies.year <= ${new Date().getFullYear()}`

    try {
        const result = await pool.query(
            `${MOVIE_SELECT} ${where} GROUP BY movies.id ORDER BY ${order} LIMIT $1 OFFSET $2`,
            [limit, offset]
        )
        res.json(result.rows)
    } catch (err) {
        console.error("DB Error:", err);
        res.status(500).json({ error: err.message })
    }
})

router.get('/search', async (req, res) => {
    const { q } = req.query
    if (!q) return res.status(400).json({ error: 'paramètre q manquant' })

    try {
        const result = await pool.query(
            `${MOVIE_SELECT} WHERE movies.title ILIKE $1 GROUP BY movies.id ORDER BY movies.year DESC LIMIT 20`,
            [`%${q}%`]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.get('/:id/user-status', authMiddleware, async (req, res) => {
    try {
        const [watchlist, review] = await Promise.all([
            pool.query(
                'SELECT watched FROM watchlist WHERE user_id = $1 AND movie_id = $2',
                [req.user.id, req.params.id]
            ),
            pool.query(
                'SELECT rating FROM reviews WHERE user_id = $1 AND movie_id = $2',
                [req.user.id, req.params.id]
            )
        ])
        res.json({
            in_watchlist: watchlist.rows.length > 0,
            watched: watchlist.rows[0]?.watched ?? false,
            user_rating: review.rows[0]?.rating ?? null
        })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.get('/:id/details', async (req, res) => {
    try {
        const movie = await pool.query(
            `${MOVIE_SELECT} WHERE movies.id = $1 GROUP BY movies.id`,
            [req.params.id]
        )
        if (!movie.rows[0]) return res.status(404).json({ error: 'film introuvable' })

        // cherche le film sur TMDB par titre et année
        const search = await fetch(
            `https://api.themoviedb.org/3/search/movie?api_key=${process.env.TMDB_API_KEY}&language=fr-FR&query=${encodeURIComponent(movie.rows[0].title)}&year=${movie.rows[0].year || ''}`
        )
        const searchData = await search.json()
        const tmdbMovie = searchData.results?.[0]

        if (!tmdbMovie) return res.json(movie.rows[0])

        // recupere les details complets
        const details = await fetch(
            `https://api.themoviedb.org/3/movie/${tmdbMovie.id}?api_key=${process.env.TMDB_API_KEY}&language=fr-FR&append_to_response=credits`
        )
        const data = await details.json()

        res.json({
            ...movie.rows[0],
            genres: data.genres?.map(g => g.name) || [],
            runtime: data.runtime,
            cast: data.credits?.cast?.slice(0, 6).map(a => a.name) || [],
            director: data.credits?.crew?.find(c => c.job === 'Director')?.name || null,
            rating_tmdb: data.vote_average,
            backdrop_url: data.backdrop_path ? `https://image.tmdb.org/t/p/original${data.backdrop_path}` : null,
            tagline: data.tagline
        })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// un film par id
router.get('/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM movies WHERE id = $1', [req.params.id])
        if (!result.rows[0]) return res.status(404).json({ error: 'film introuvable' })
        res.json(result.rows[0])
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// ajouter un film - admin seulement
router.post('/', authMiddleware, adminMiddleware, async (req, res) => {
    const { title, year, director, description, poster_url } = req.body
    if (!title) return res.status(400).json({ error: 'titre manquant' })

    try {
        const result = await pool.query(
            'INSERT INTO movies (title, year, director, description, poster_url, added_by) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
            [title, year, director, description, poster_url, req.user.id]
        )
        res.status(201).json(result.rows[0])
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// modifier un film - admin seulement
router.put('/:id', authMiddleware, adminMiddleware, async (req, res) => {
    const { title, year, director, description, poster_url } = req.body

    try {
        const result = await pool.query(
            'UPDATE movies SET title=$1, year=$2, director=$3, description=$4, poster_url=$5 WHERE id=$6 RETURNING *',
            [title, year, director, description, poster_url, req.params.id]
        )
        if (!result.rows[0]) return res.status(404).json({ error: 'film introuvable' })
        res.json(result.rows[0])
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// supprimer un film - admin seulement
router.delete('/:id', authMiddleware, adminMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM movies WHERE id = $1', [req.params.id])
        res.json({ ok: true })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

module.exports = router
const router = require('express').Router()
const pool = require('../db')
const { authMiddleware } = require('../middlewares/auth')
const { broadcast } = require('../websocket')

// mes reviews (pour indicateurs sur les cards)
router.get('/me', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT movie_id, rating FROM reviews WHERE user_id = $1',
            [req.user.id]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// activité récente (page d'accueil)
router.get('/recent', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT reviews.id, reviews.rating, reviews.created_at,
                   users.id as user_id, users.username,
                   movies.id as movie_id, movies.title as movie_title, movies.poster_url, movies.year
            FROM reviews
            JOIN users ON reviews.user_id = users.id
            JOIN movies ON reviews.movie_id = movies.id
            ORDER BY reviews.created_at DESC
            LIMIT 12
        `)
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// reviews d'un film
router.get('/movie/:movie_id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT reviews.*, users.username, users.id as user_id
             FROM reviews 
             JOIN users ON reviews.user_id = users.id 
             WHERE reviews.movie_id = $1 
             ORDER BY reviews.created_at DESC`,
            [req.params.movie_id]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// reviews d'un user
router.get('/user/:user_id', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT reviews.*, movies.title, movies.poster_url 
             FROM reviews 
             JOIN movies ON reviews.movie_id = movies.id 
             WHERE reviews.user_id = $1 
             ORDER BY reviews.created_at DESC`,
            [req.params.user_id]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// ajouter une review
router.post('/', authMiddleware, async (req, res) => {
    const { movie_id, rating, content } = req.body
    if (!movie_id || !rating) return res.status(400).json({ error: 'champs manquants' })

    try {
        const result = await pool.query(
            'INSERT INTO reviews (user_id, movie_id, rating, content) VALUES ($1, $2, $3, $4) RETURNING *',
            [req.user.id, movie_id, rating, content]
        )
        
        // Ajouter automatiquement aux films vus
        await pool.query(
            `INSERT INTO watchlist (user_id, movie_id, watched) 
             VALUES ($1, $2, true) 
             ON CONFLICT (user_id, movie_id) 
             DO UPDATE SET watched = true`,
            [req.user.id, movie_id]
        )
        const movie = await pool.query('SELECT title FROM movies WHERE id = $1', [movie_id])
        const reviewData = {
            ...result.rows[0],
            username: req.user.username,
            movie_title: movie.rows[0]?.title || ''
        }
        res.status(201).json(reviewData)
        broadcast({ type: 'new_review', data: reviewData })
    } catch (err) {
        if (err.code === '23505') return res.status(409).json({ error: 'vous avez déjà noté ce film' })
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// modifier une review
router.put('/:id', authMiddleware, async (req, res) => {
    const { rating, content } = req.body

    try {
        const result = await pool.query(
            'UPDATE reviews SET rating=$1, content=$2 WHERE id=$3 AND user_id=$4 RETURNING *',
            [rating, content, req.params.id, req.user.id]
        )
        if (!result.rows[0]) return res.status(404).json({ error: 'review introuvable' })
        res.json(result.rows[0])
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// supprimer une review
router.delete('/:id', authMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM reviews WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id])
        res.json({ ok: true })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

module.exports = router
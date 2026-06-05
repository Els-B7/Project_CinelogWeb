const router = require('express').Router()
const pool = require('../db')
const { authMiddleware } = require('../middlewares/auth')

// watchlist du user connecté
router.get('/', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT watchlist.*, movies.title, movies.poster_url, movies.year 
             FROM watchlist 
             JOIN movies ON watchlist.movie_id = movies.id 
             WHERE watchlist.user_id = $1 
             ORDER BY watchlist.added_at DESC`,
            [req.user.id]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// ajouter a la watchlist
router.post('/', authMiddleware, async (req, res) => {
    const { movie_id } = req.body
    if (!movie_id) return res.status(400).json({ error: 'movie_id manquant' })

    try {
        const result = await pool.query(
            'INSERT INTO watchlist (user_id, movie_id) VALUES ($1, $2) RETURNING *',
            [req.user.id, movie_id]
        )
        res.status(201).json(result.rows[0])
    } catch (err) {
        if (err.code === '23505') return res.status(409).json({ error: 'déjà dans la watchlist' })
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// marquer comme vu
router.patch('/:movie_id/watched', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            'UPDATE watchlist SET watched=true WHERE user_id=$1 AND movie_id=$2 RETURNING *',
            [req.user.id, req.params.movie_id]
        )
        if (!result.rows[0]) return res.status(404).json({ error: 'film introuvable dans la watchlist' })
        res.json(result.rows[0])
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// supprimer de la watchlist
router.delete('/:movie_id', authMiddleware, async (req, res) => {
    try {
        await pool.query('DELETE FROM watchlist WHERE user_id=$1 AND movie_id=$2', [req.user.id, req.params.movie_id])
        res.json({ ok: true })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

module.exports = router
const router = require('express').Router()
const pool = require('../db')
const { authMiddleware } = require('../middlewares/auth')

// top users
router.get('/all', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT id, username, created_at,
                    (SELECT COUNT(*)::int FROM follows WHERE followed_id = users.id) as followers
             FROM users
             ORDER BY followers DESC, username ASC
             LIMIT 50`
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// recherche de membres
router.get('/search', async (req, res) => {
    const { q } = req.query
    if (!q || q.trim().length < 2) return res.status(400).json({ error: 'minimum 2 caractères' })

    try {
        const result = await pool.query(
            `SELECT id, username, created_at,
                    (SELECT COUNT(*)::int FROM follows WHERE followed_id = users.id) as followers
             FROM users
             WHERE username ILIKE $1
             ORDER BY username ASC
             LIMIT 20`,
            [`%${q.trim()}%`]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// watchlist publique d'un user
router.get('/:id/watchlist', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT watchlist.*, movies.title, movies.poster_url, movies.year
             FROM watchlist
             JOIN movies ON watchlist.movie_id = movies.id
             WHERE watchlist.user_id = $1
             ORDER BY watchlist.added_at DESC`,
            [req.params.id]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// films vus d'un user
router.get('/:id/watched', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT watchlist.*, movies.title, movies.poster_url, movies.year
             FROM watchlist
             JOIN movies ON watchlist.movie_id = movies.id
             WHERE watchlist.user_id = $1 AND watchlist.watched = true
             ORDER BY watchlist.added_at DESC`,
            [req.params.id]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// abonnés d'un user
router.get('/:id/followers', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT users.id, users.username
             FROM follows
             JOIN users ON follows.follower_id = users.id
             WHERE follows.followed_id = $1
             ORDER BY follows.created_at DESC`,
            [req.params.id]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// abonnements d'un user
router.get('/:id/following', async (req, res) => {
    try {
        const result = await pool.query(
            `SELECT users.id, users.username
             FROM follows
             JOIN users ON follows.followed_id = users.id
             WHERE follows.follower_id = $1
             ORDER BY follows.created_at DESC`,
            [req.params.id]
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// profil d'un user
router.get('/:id', async (req, res) => {
    try {
        const user = await pool.query(
            'SELECT id, username, created_at FROM users WHERE id = $1',
            [req.params.id]
        )
        if (!user.rows[0]) return res.status(404).json({ error: 'utilisateur introuvable' })

        const stats = await pool.query(`
            SELECT 
                (SELECT COUNT(*) FROM reviews WHERE user_id = $1) as total_reviews,
                (SELECT COUNT(*) FROM watchlist WHERE user_id = $1) as total_watchlist,
                (SELECT COUNT(*) FROM watchlist WHERE user_id = $1 AND watched = true) as total_watched,
                (SELECT COUNT(*) FROM follows WHERE follower_id = $1) as following,
                (SELECT COUNT(*) FROM follows WHERE followed_id = $1) as followers
        `, [req.params.id])

        res.json({ ...user.rows[0], ...stats.rows[0] })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// reviews d'un user
router.get('/:id/reviews', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT reviews.*, movies.title, movies.poster_url
            FROM reviews
            JOIN movies ON reviews.movie_id = movies.id
            WHERE reviews.user_id = $1
            ORDER BY reviews.created_at DESC
        `, [req.params.id])
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// follow un user
router.post('/:id/follow', authMiddleware, async (req, res) => {
    if (parseInt(req.params.id) === req.user.id) return res.status(400).json({ error: 'vous ne pouvez pas vous suivre vous-même' })

    try {
        await pool.query(
            'INSERT INTO follows (follower_id, followed_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
            [req.user.id, req.params.id]
        )
        res.json({ ok: true })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// unfollow un user
router.delete('/:id/follow', authMiddleware, async (req, res) => {
    try {
        await pool.query(
            'DELETE FROM follows WHERE follower_id = $1 AND followed_id = $2',
            [req.user.id, req.params.id]
        )
        res.json({ ok: true })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

// check si on follow un user
router.get('/:id/follow', authMiddleware, async (req, res) => {
    try {
        const result = await pool.query(
            'SELECT * FROM follows WHERE follower_id = $1 AND followed_id = $2',
            [req.user.id, req.params.id]
        )
        res.json({ following: result.rows.length > 0 })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

module.exports = router
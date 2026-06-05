const router = require('express').Router()
const pool = require('../db')
const { authMiddleware, adminMiddleware } = require('../middlewares/auth')

router.use(authMiddleware, adminMiddleware)

router.get('/stats', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT
                (SELECT COUNT(*)::int FROM users) as users,
                (SELECT COUNT(*)::int FROM movies) as movies,
                (SELECT COUNT(*)::int FROM reviews) as reviews,
                (SELECT COUNT(*)::int FROM watchlist) as watchlist_entries,
                (SELECT COUNT(*)::int FROM follows) as follows
        `)
        res.json(result.rows[0])
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.get('/movies', async (req, res) => {
    const { q } = req.query
    try {
        if (q) {
            const result = await pool.query(
                `SELECT movies.*,
                        ROUND(AVG(reviews.rating)::numeric, 1) as avg_rating,
                        COUNT(reviews.id)::int as review_count
                 FROM movies
                 LEFT JOIN reviews ON reviews.movie_id = movies.id
                 WHERE movies.title ILIKE $1
                 GROUP BY movies.id
                 ORDER BY movies.title ASC
                 LIMIT 100`,
                [`%${q}%`]
            )
            return res.json(result.rows)
        }
        const result = await pool.query(
            `SELECT movies.*,
                    ROUND(AVG(reviews.rating)::numeric, 1) as avg_rating,
                    COUNT(reviews.id)::int as review_count
             FROM movies
             LEFT JOIN reviews ON reviews.movie_id = movies.id
             GROUP BY movies.id
             ORDER BY movies.title ASC
             LIMIT 500`
        )
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.get('/reviews', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT reviews.id, reviews.rating, reviews.content, reviews.created_at,
                   users.id as user_id, users.username,
                   movies.id as movie_id, movies.title as movie_title
            FROM reviews
            JOIN users ON reviews.user_id = users.id
            JOIN movies ON reviews.movie_id = movies.id
            ORDER BY reviews.created_at DESC
            LIMIT 200
        `)
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.delete('/reviews/:id', async (req, res) => {
    try {
        const result = await pool.query('DELETE FROM reviews WHERE id = $1 RETURNING id', [req.params.id])
        if (!result.rows[0]) return res.status(404).json({ error: 'avis introuvable' })
        res.json({ ok: true })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.get('/users', async (req, res) => {
    try {
        const result = await pool.query(`
            SELECT users.id, users.username, users.email, users.role, users.created_at,
                   (SELECT COUNT(*)::int FROM reviews WHERE user_id = users.id) as review_count,
                   (SELECT COUNT(*)::int FROM watchlist WHERE user_id = users.id) as watchlist_count
            FROM users
            ORDER BY users.created_at DESC
            LIMIT 200
        `)
        res.json(result.rows)
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.patch('/users/:id/role', async (req, res) => {
    const { role } = req.body
    if (!['user', 'admin'].includes(role)) return res.status(400).json({ error: 'rôle invalide' })

    try {
        if (parseInt(req.params.id) === req.user.id && role !== 'admin') {
            return res.status(400).json({ error: 'vous ne pouvez pas retirer vos propres droits admin' })
        }
        const result = await pool.query(
            'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, username, role',
            [role, req.params.id]
        )
        if (!result.rows[0]) return res.status(404).json({ error: 'utilisateur introuvable' })
        res.json(result.rows[0])
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.delete('/users/:id', async (req, res) => {
    const targetId = parseInt(req.params.id, 10)
    if (targetId === req.user.id) return res.status(400).json({ error: 'vous ne pouvez pas supprimer votre propre compte' })

    try {
        const user = await pool.query('SELECT role FROM users WHERE id = $1', [targetId])
        if (!user.rows[0]) return res.status(404).json({ error: 'utilisateur introuvable' })

        const adminCount = await pool.query("SELECT COUNT(*)::int as n FROM users WHERE role = 'admin'")
        if (user.rows[0].role === 'admin' && adminCount.rows[0].n <= 1) {
            return res.status(400).json({ error: 'impossible de supprimer le dernier administrateur' })
        }

        await pool.query('DELETE FROM users WHERE id = $1', [targetId])
        res.json({ ok: true })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})
module.exports = router

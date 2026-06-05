const router = require('express').Router()
const bcrypt = require('bcrypt')
const crypto = require('crypto')
const jwt = require('jsonwebtoken')
const pool = require('../db')

const { authMiddleware } = require('../middlewares/auth')

const PEPPER = process.env.PEPPER || 'default_pepper'
const SALT_ROUNDS = 12

router.post('/register', async (req, res) => {
    const { username, email, password } = req.body
    if (!username || !email || !password) return res.status(400).json({ error: 'champs manquants' })

    try {
        const hash = await bcrypt.hash(password + PEPPER, SALT_ROUNDS)
        const result = await pool.query(
            'INSERT INTO users (username, email, password_hash) VALUES ($1, $2, $3) RETURNING id, username, role',
            [username, email, hash]
        )
        res.status(201).json(result.rows[0])
    } catch (err) {
        if (err.code === '23505') return res.status(409).json({ error: 'email ou username déjà pris' })
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.post('/login', async (req, res) => {
    const { email, password } = req.body
    console.log('🔓 Login attempt:', email)
    if (!email || !password) return res.status(400).json({ error: 'champs manquants' })

    try {
        const result = await pool.query('SELECT * FROM users WHERE email = $1', [email])
        const user = result.rows[0]
        if (!user) {
            console.log('❌ User not found:', email)
            return res.status(401).json({ error: 'identifiants incorrects' })
        }

        // Vérifier avec SHA256 (pour admin créé avec seed-admin.js)
        const sha256Hash = crypto.createHash('sha256').update(password + PEPPER).digest('hex')
        const validSha = sha256Hash === user.password_hash
        console.log('SHA256 check:', validSha ? '✅' : '❌')
        
        // Ou vérifier avec bcrypt (pour users créés avec register)
        const validBcrypt = await bcrypt.compare(password + PEPPER, user.password_hash).catch(() => false)
        console.log('Bcrypt check:', validBcrypt ? '✅' : '❌')
        
        const valid = validSha || validBcrypt
        if (!valid) {
            console.log('❌ Invalid password')
            return res.status(401).json({ error: 'identifiants incorrects' })
        }

        console.log('✅ Login successful for:', email)

        const access_token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '15m' }
        )
        const refresh_token = jwt.sign(
            { id: user.id },
            process.env.JWT_REFRESH_SECRET,
            { expiresIn: '7d' }
        )

        res.cookie('access_token', access_token, {
            httpOnly: true,
            secure: false,
            sameSite: 'Lax',
            maxAge: 15 * 60 * 1000
        })
        res.cookie('refresh_token', refresh_token, {
            httpOnly: true,
            secure: false,
            sameSite: 'Lax',
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        res.json({ 
            id: user.id, 
            username: user.username, 
            role: user.role,
            access_token,
            refresh_token
        })
    } catch (err) {
        res.status(500).json({ error: 'erreur serveur' })
    }
})

router.post('/refresh', async (req, res) => {
    const token = req.cookies?.refresh_token
    if (!token) return res.status(401).json({ error: 'non autorisé' })

    try {
        const decoded = jwt.verify(token, process.env.JWT_REFRESH_SECRET)
        const result = await pool.query(
            'SELECT id, username, role FROM users WHERE id = $1',
            [decoded.id]
        )
        const user = result.rows[0]
        if (!user) return res.status(403).json({ error: 'utilisateur introuvable' })

        const access_token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: '15m' }
        )
        res.cookie('access_token', access_token, {
            httpOnly: true,
            secure: true,
            sameSite: 'Strict',
            maxAge: 15 * 60 * 1000
        })
        res.json({ ok: true })
    } catch (err) {
        res.status(403).json({ error: 'refresh token invalide' })
    }
})

router.post('/logout', (req, res) => {
    res.clearCookie('access_token')
    res.clearCookie('refresh_token')
    res.json({ ok: true })
})

router.get('/me', authMiddleware, (req, res) => {
    res.json({ id: req.user.id, username: req.user.username, role: req.user.role })
})

module.exports = router
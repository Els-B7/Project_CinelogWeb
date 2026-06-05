const jwt = require('jsonwebtoken')

function authMiddleware(req, res, next) {
    // Cherche le token dans Authorization header (Bearer token) ou cookies
    let token = req.cookies?.access_token
    
    const authHeader = req.headers.authorization
    if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.slice(7)
    }
    
    if (!token) return res.status(401).json({ error: 'non autorisé' })

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET)
        req.user = decoded
        next()
    } catch (err) {
        return res.status(403).json({ error: 'token invalide' })
    }
}

function adminMiddleware(req, res, next) {
    if (req.user?.role !== 'admin') return res.status(403).json({ error: 'accès refusé' })
    next()
}

module.exports = { authMiddleware, adminMiddleware }
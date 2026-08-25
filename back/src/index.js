require('dotenv').config()

const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const https = require('https')
const fs = require('fs')
const path = require('path')

const authRouter = require('./routes/auth')
const moviesRouter = require('./routes/movies')
const reviewsRouter = require('./routes/reviews')
const watchlistRouter = require('./routes/watchlist')
const usersRouter = require('./routes/users')
const adminRouter = require('./routes/admin')
const { initWebSocket } = require('./websocket')

const app = express()

app.use(cors({
    origin: function (origin, callback) {
        callback(null, true);
    },
    credentials: true
}))
app.use(express.json())
app.use(cookieParser())

app.use('/api/auth', authRouter)
app.use('/api/movies', moviesRouter)
app.use('/api/reviews', reviewsRouter)
app.use('/api/watchlist', watchlistRouter)
app.use('/api/users', usersRouter)
app.use('/api/admin', adminRouter)

const http = require('http')

let server;

if (process.env.NODE_ENV === 'production' || process.env.RENDER) {
    // Sur Render, le HTTPS est géré automatiquement par la plateforme
    server = http.createServer(app)
    initWebSocket(server)
    const port = process.env.PORT || 4000
    server.listen(port, () => console.log(`Back lancé sur le port ${port} (HTTP - Production)`))
} else {
    // En local, on garde HTTPS avec les certificats
    const certPath = process.env.CERT_PATH || path.join(__dirname, '..', 'certs')
    const sslOptions = {
        key: fs.readFileSync(path.join(certPath, 'localhost.key')),
        cert: fs.readFileSync(path.join(certPath, 'localhost.crt'))
    }
    server = https.createServer(sslOptions, app)
    initWebSocket(server)
    server.listen(4000, () => console.log('Back lancé sur le port 4000 (HTTPS Local)'))
}
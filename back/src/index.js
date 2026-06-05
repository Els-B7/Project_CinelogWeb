require('dotenv').config()

const express = require('express')
const cors = require('cors')
const cookieParser = require('cookie-parser')
const http = require('http')

const authRouter = require('./routes/auth')
const moviesRouter = require('./routes/movies')
const reviewsRouter = require('./routes/reviews')
const watchlistRouter = require('./routes/watchlist')
const { initWebSocket } = require('./websocket')

const app = express()

const usersRouter = require('./routes/users')
const adminRouter = require('./routes/admin')

app.use(cors({
    origin: [
        'https://localhost', 'https://localhost:8443', 'http://localhost', 'http://localhost:8443',
        'http://127.0.0.1', 'http://127.0.0.1:80', 'http://127.0.0.1:8000', 'http://localhost:8000'
    ],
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

const server = http.createServer(app)
initWebSocket(server)

server.listen(4000, () => console.log('back lancé sur le port 4000'))
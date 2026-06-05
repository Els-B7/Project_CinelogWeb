let currentOffset = 0
let currentSort = 'title'
let loading = false
let hasMore = true
const LIMIT = 24
let watchlistIds = new Set()
let userRatings = new Map()

function starsHtml(rating) {
    const full = Math.round(parseFloat(rating))
    let s = ''
    for (let i = 1; i <= 5; i++) {
        s += `<span class="${i <= full ? 'lb-star-on' : 'lb-star-off'}">★</span>`
    }
    return s
}

function formatDate(iso) {
    return new Date(iso).toLocaleDateString('fr-FR', { month: 'short', day: 'numeric' })
}

function renderActivityCard(item) {
    const card = document.createElement('article')
    card.className = 'lb-poster-card'
    card.innerHTML = `
        <a href="movie.html?id=${item.movie_id}" class="lb-poster-link">
            <img src="${item.poster_url || 'css/no-poster.png'}" alt="${item.movie_title}" loading="lazy" />
        </a>
        <a href="profile.html?id=${item.user_id}" class="lb-poster-user">
            <span class="lb-avatar sm">${item.username[0].toUpperCase()}</span>
            <span>${item.username}</span>
        </a>
        <div class="lb-poster-meta">
            <span class="lb-stars">${starsHtml(item.rating)}</span>
            <span class="lb-poster-date">${formatDate(item.created_at)}</span>
        </div>
    `
    return card
}

function renderBrowseCard(movie) {
    const rated = userRatings.has(movie.id)
    const inList = watchlistIds.has(movie.id)
    const card = document.createElement('article')
    card.className = 'lb-poster-card lb-poster-card--browse'
    card.innerHTML = `
        <a href="movie.html?id=${movie.id}" class="lb-poster-link">
            <img src="${movie.poster_url || 'css/no-poster.png'}" alt="${movie.title}" loading="lazy" />
            ${inList || rated ? `<span class="lb-poster-badge">${rated ? '★' + userRatings.get(movie.id) : '●'}</span>` : ''}
        </a>
        <div class="lb-poster-meta">
            <span class="lb-poster-title">${movie.title}</span>
            ${movie.review_count > 0
                ? `<span class="lb-stars">${starsHtml(movie.avg_rating)} <span class="lb-muted">${parseFloat(movie.avg_rating).toFixed(1)}</span></span>`
                : `<span class="lb-muted">${movie.year || ''}</span>`}
        </div>
    `
    return card
}

async function loadRecentActivity() {
    const row = document.getElementById('activity-row')
    if (!row) return
    const res = await fetch(`${API}/reviews/recent`)
    const items = res.ok ? await res.json() : []
    row.innerHTML = ''
    if (items.length === 0) {
        row.innerHTML = '<p class="lb-empty">Aucune activité pour le moment.</p>'
        return
    }
    items.forEach(item => row.appendChild(renderActivityCard(item)))
}

async function loadUserStatus() {
    watchlistIds = new Set()
    userRatings = new Map()
    try {
        const [wlRes, revRes] = await Promise.all([
            fetch(`${API}/watchlist`, { credentials: 'include' }),
            fetch(`${API}/reviews/me`, { credentials: 'include' })
        ])
        if (wlRes.ok) (await wlRes.json()).forEach(m => watchlistIds.add(m.movie_id))
        if (revRes.ok) (await revRes.json()).forEach(r => userRatings.set(r.movie_id, r.rating))
    } catch { /* ignore */ }
}

async function loadMovies(reset = false) {
    if (loading || !hasMore) return
    loading = true
    if (reset) {
        currentOffset = 0
        hasMore = true
        document.getElementById('movies-grid').innerHTML = ''
    }
    const res = await fetch(`${API}/movies?sort=${currentSort}&limit=${LIMIT}&offset=${currentOffset}`)
    const movies = await res.json()
    const grid = document.getElementById('movies-grid')
    if (movies.length < LIMIT) hasMore = false
    movies.forEach(m => grid.appendChild(renderBrowseCard(m)))
    currentOffset += movies.length
    loading = false
}

let wsRetries = 0

function initWebSocket() {
    const ws = new WebSocket(getWsUrl())
    ws.onopen = () => { wsRetries = 0 }
    ws.onmessage = (event) => {
        const msg = JSON.parse(event.data)
        if (msg.type === 'new_review') prependLiveFeed(msg.data)
    }
    ws.onclose = () => {
        wsRetries++
        setTimeout(initWebSocket, Math.min(3000 * wsRetries, 30000))
    }
    ws.onerror = () => ws.close()
}

function prependLiveFeed(review) {
    const feed = document.getElementById('activity-feed')
    if (!feed) return
    const el = document.createElement('div')
    el.className = 'lb-feed-item'
    const userLink = review.user_id
        ? `<a href="profile.html?id=${review.user_id}">${review.username}</a>`
        : review.username
    el.innerHTML = `${userLink} a noté <a href="movie.html?id=${review.movie_id || ''}"><strong>${review.movie_title}</strong></a> — ${review.rating}/5`
    feed.prepend(el)
    setTimeout(() => el.remove(), 10000)
}

function initScrollInfini() {
    window.addEventListener('scroll', () => {
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 400) {
            loadMovies()
        }
    })
}

let searchTimeout = null

async function main() {
    const user = await initNav()

    if (user) {
        document.getElementById('welcome-header').style.display = 'block'
        document.getElementById('welcome-name').textContent = user.username
        await loadUserStatus()
    }

    await loadRecentActivity()
    await loadMovies()
    initWebSocket()
    initScrollInfini()

    document.getElementById('nav-search')?.addEventListener('click', (e) => {
        e.preventDefault()
        document.getElementById('search-input')?.focus()
        document.getElementById('search')?.scrollIntoView({ behavior: 'smooth' })
    })

    document.getElementById('sort-select').onchange = (e) => {
        currentSort = e.target.value
        loadMovies(true)
    }

    document.getElementById('search-input').oninput = (e) => {
        clearTimeout(searchTimeout)
        const q = e.target.value.trim()
        if (q.length === 0) {
            hasMore = true
            loadMovies(true)
            return
        }
        searchTimeout = setTimeout(async () => {
            const res = await fetch(`${API}/movies/search?q=${encodeURIComponent(q)}`)
            const movies = await res.json()
            const grid = document.getElementById('movies-grid')
            grid.innerHTML = ''
            hasMore = false
            movies.forEach(m => grid.appendChild(renderBrowseCard(m)))
        }, 400)
    }
}

main()

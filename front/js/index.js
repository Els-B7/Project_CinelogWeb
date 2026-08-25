let currentOffset = parseInt(sessionStorage.getItem('cinelog_offset')) || 0
let currentSort = sessionStorage.getItem('cinelog_sort') || 'title'
let loading = false
let hasMore = true
const LIMIT = 24
let watchlistIds = new Set()
let userRatings = new Map()

// sauvegarde du scroll
window.addEventListener('beforeunload', () => {
    sessionStorage.setItem('cinelog_offset', currentOffset)
    sessionStorage.setItem('cinelog_sort', currentSort)
    sessionStorage.setItem('cinelog_scroll', window.scrollY)
    const grid = document.getElementById('movies-grid')
    if (grid) sessionStorage.setItem('cinelog_movies_html', grid.innerHTML)
})

function starsHtml(rating) {
    const val = parseFloat(rating)
    const full = Math.floor(val)
    const hasHalf = (val - full) >= 0.5
    let s = ''
    for (let i = 1; i <= 5; i++) {
        if (i <= full) {
            s += `<span class="lb-star-on">★</span>`
        } else if (i === full + 1 && hasHalf) {
            s += `<span class="half-active" style="display:inline-block; background:linear-gradient(90deg, var(--lb-star-on) 50%, var(--lb-star-off) 50%); -webkit-background-clip:text; -webkit-text-fill-color:transparent;">★</span>`
        } else {
            s += `<span class="lb-star-off">★</span>`
        }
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

let initialLoadDone = false;

async function loadMovies(reset = false) {
    if (loading || !hasMore) return
    loading = true
    const grid = document.getElementById('movies-grid')

    if (reset) {
        currentOffset = 0
        hasMore = true
        grid.innerHTML = ''
        sessionStorage.removeItem('cinelog_movies_html')
    } else if (!initialLoadDone) {
        initialLoadDone = true;
        const cachedHtml = sessionStorage.getItem('cinelog_movies_html')
        if (cachedHtml && currentOffset > 0) {
            grid.innerHTML = cachedHtml;
            loading = false;
            const scrollY = sessionStorage.getItem('cinelog_scroll')
            if (scrollY) setTimeout(() => window.scrollTo(0, parseInt(scrollY)), 50)
            return;
        }
    }

    const res = await fetch(`${API}/movies?sort=${currentSort}&limit=${LIMIT}&offset=${currentOffset}`)
    const movies = await res.json()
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

async function initSponsoredSlider() {
    const section = document.getElementById('sponsored-section')
    const slider = document.getElementById('sponsored-slider')
    if (!slider) return

    try {
        const res = await fetch(`${API}/movies?sort=popular&limit=4`)
        if (!res.ok) return
        const sponsored = await res.json()
        if (sponsored.length === 0) {
            section.style.display = 'none'
            return
        }
        
        let html = ''
        sponsored.forEach((movie, index) => {
            html += `
                <div class="sponsor-slide ${index === 0 ? 'active' : ''}" style="background-image: linear-gradient(90deg, rgba(7, 8, 14, 0.95) 35%, rgba(7, 8, 14, 0.3) 100%), url('${movie.poster_url || 'css/no-poster.png'}')">
                    <div class="sponsor-content">
                        <span class="sponsor-badge">À LA UNE</span>
                        <h2>${movie.title}</h2>
                        <p class="sponsor-desc">${movie.description ? movie.description.slice(0, 180) + '...' : 'Découvrez ce chef-d\'œuvre sur Cinelog.'}</p>
                        <a href="movie.html?id=${movie.id}" class="btn-sponsor">Voir le film</a>
                    </div>
                    <div class="sponsor-poster">
                        <img src="${movie.poster_url || 'css/no-poster.png'}" alt="${movie.title}" />
                    </div>
                </div>
            `
        })
        slider.innerHTML = html

        let currentSlide = 0
        const slides = slider.querySelectorAll('.sponsor-slide')
        if (slides.length <= 1) return

        setInterval(() => {
            slides[currentSlide].classList.remove('active')
            currentSlide = (currentSlide + 1) % slides.length
            slides[currentSlide].classList.add('active')
        }, 5000)

    } catch (e) {
        section.style.display = 'none'
    }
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
    initSponsoredSlider()
    initWebSocket()
    initScrollInfini()

    document.getElementById('sort-select').onchange = (e) => {
        currentSort = e.target.value
        loadMovies(true)
    }
    const sortSelect = document.getElementById('sort-select')
    if (sortSelect && currentSort) {
        sortSelect.value = currentSort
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

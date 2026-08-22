const params = new URLSearchParams(window.location.search)
const userId = params.get('id')

function isOwnProfile(currentUser) {
    return currentUser && currentUser.id === parseInt(userId, 10)
}

function renderMovieGrid(movies, container, emptyMsg) {
    container.innerHTML = ''
    if (movies.length === 0) {
        container.innerHTML = `<p class="empty-msg">${emptyMsg}</p>`
        return
    }
    const grid = document.createElement('div')
    grid.className = 'grid'
    movies.forEach(m => {
        const card = document.createElement('div')
        card.className = `movie-card${m.watched ? ' watched' : ''}`
        card.innerHTML = `
            <img src="${m.poster_url || 'css/no-poster.png'}" alt="${m.title}" />
            <div class="movie-info">
                <h3>${m.title}</h3>
                <span>${m.year || ''}</span>
                ${m.watched ? '<span class="tag-vu">Vu ✓</span>' : ''}
            </div>
        `
        card.onclick = () => { window.location.href = `movie.html?id=${m.movie_id}` }
        grid.appendChild(card)
    })
    container.appendChild(grid)
}

async function loadProfile(currentUser) {
    const res = await fetch(`${API}/users/${userId}`)
    if (!res.ok) {
        document.getElementById('profile-header').innerHTML = '<p class="empty-msg">Utilisateur introuvable.</p>'
        return
    }
    const user = await res.json()
    const own = isOwnProfile(currentUser)

    let isFollowing = false
    if (currentUser && !own) {
        const followRes = await fetch(`${API}/users/${userId}/follow`, { credentials: 'include' })
        if (followRes.ok) {
            const followData = await followRes.json()
            isFollowing = followData.following
        }
    }

    document.title = `${user.username} - Cinelog`

    document.getElementById('profile-header').innerHTML = `
        <div class="profile-info">
            <div class="profile-avatar">${user.username[0].toUpperCase()}</div>
            <div>
                <h1>${user.username}</h1>
                <p class="profile-date">Membre depuis ${new Date(user.created_at).toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' })}</p>
                <div class="profile-stats">
                    <div class="stat">
                        <span class="stat-number">${user.total_reviews}</span>
                        <span class="stat-label">Avis</span>
                    </div>
                    <div class="stat">
                        <span class="stat-number">${user.total_watched}</span>
                        <span class="stat-label">Films vus</span>
                    </div>
                    <a href="follows.html?id=${userId}&type=followers" class="stat stat-link">
                        <span class="stat-number">${user.followers}</span>
                        <span class="stat-label">Abonnés</span>
                    </a>
                    <a href="follows.html?id=${userId}&type=following" class="stat stat-link">
                        <span class="stat-number">${user.following}</span>
                        <span class="stat-label">Abonnements</span>
                    </a>
                </div>
                ${currentUser && !own ? `
                    <button type="button" id="btn-follow" class="${isFollowing ? 'btn-unfollow' : 'btn-follow-action'}">
                        ${isFollowing ? 'Ne plus suivre' : 'Suivre'}
                    </button>
                ` : ''}
            </div>
        </div>
    `
    if (own) {
        document.querySelector('.tab-own')?.style.setProperty('display', 'inline-block')
    }

    if (currentUser && !own) {
        const btn = document.getElementById('btn-follow')
        btn.onclick = async () => {
            if (isFollowing) {
                await fetch(`${API}/users/${userId}/follow`, { method: 'DELETE', credentials: 'include' })
                isFollowing = false
                btn.textContent = 'Suivre'
                btn.className = 'btn-follow-action'
            } else {
                await fetch(`${API}/users/${userId}/follow`, { method: 'POST', credentials: 'include' })
                isFollowing = true
                btn.textContent = 'Ne plus suivre'
                btn.className = 'btn-unfollow'
            }
        }
    }
}

async function loadReviews(currentUser) {
    const res = await fetch(`${API}/users/${userId}/reviews`)
    const reviews = await res.json()
    const container = document.getElementById('tab-reviews')
    container.innerHTML = ''

    if (reviews.length === 0) {
        container.innerHTML = '<p class="empty-msg">Aucun avis pour le moment.</p>'
        return
    }

    const own = isOwnProfile(currentUser)

    reviews.forEach(r => {
        const div = document.createElement('div')
        div.className = 'profile-review-card'
        
        let deleteBtnHTML = ''
        if (own) {
            deleteBtnHTML = `<button type="button" class="btn-delete-review" data-id="${r.id}" style="float: right; font-size: 0.8rem; padding: 2px 6px; color: white; background: #e74c3c; border: none; border-radius: 4px; cursor: pointer; z-index: 10; position: relative;">Supprimer</button>`
        }

        div.innerHTML = `
            <img src="${r.poster_url || 'css/no-poster.png'}" alt="${r.title}" data-movie="${r.movie_id}" />
            <div class="profile-review-info">
                ${deleteBtnHTML}
                <h3 data-movie="${r.movie_id}">${r.title}</h3>
                <span class="review-rating">${'★'.repeat(Math.round(r.rating))}${'☆'.repeat(5 - Math.round(r.rating))}</span>
                <p>${r.content || ''}</p>
                <small>${new Date(r.created_at).toLocaleDateString('fr-FR')}</small>
            </div>
        `
        div.querySelectorAll('[data-movie]').forEach(el => {
            el.onclick = () => { window.location.href = `movie.html?id=${r.movie_id}` }
        })
        container.appendChild(div)
    })

    container.querySelectorAll('.btn-delete-review').forEach(btn => {
        btn.onclick = async (e) => {
            e.stopPropagation()
            if (confirm("Voulez-vous vraiment supprimer cet avis ?")) {
                const res = await fetch(`${API}/reviews/${btn.dataset.id}`, { method: 'DELETE', credentials: 'include' })
                if (res.ok) {
                    await loadReviews(currentUser)
                    await loadProfile(currentUser)
                } else {
                    alert("Erreur lors de la suppression")
                }
            }
        }
    })
}

async function loadWatched() {
    const res = await fetch(`${API}/users/${userId}/watched`)
    const movies = res.ok ? await res.json() : []
    renderMovieGrid(movies, document.getElementById('tab-watched'), 'Aucun film marqué comme vu.')
}

async function loadWatchlist() {
    const res = await fetch(`${API}/users/${userId}/watchlist`)
    const movies = res.ok ? await res.json() : []
    const pending = movies.filter(m => !m.watched)
    renderMovieGrid(pending, document.getElementById('tab-watchlist'), 'Aucun film à voir dans la liste.')
}

function initTabs() {
    document.querySelectorAll('.tab').forEach(tab => {
        tab.onclick = () => {
            document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'))
            document.querySelectorAll('.tab-content').forEach(c => c.style.display = 'none')
            tab.classList.add('active')
            document.getElementById(`tab-${tab.dataset.tab}`).style.display = 'block'
        }
    })
}

async function main() {
    if (!userId) {
        window.location.href = 'index.html'
        return
    }
    const currentUser = await initNav()
    await loadProfile(currentUser)
    await loadReviews(currentUser)
    await loadWatched()
    if (isOwnProfile(currentUser)) {
        await loadWatchlist()
    }
    initTabs()
}

main()

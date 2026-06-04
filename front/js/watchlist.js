async function loadWatchlist() {
    const res = await fetch(`${API}/watchlist`, { credentials: 'include' })
    if (!res.ok) {
        window.location.href = 'login.html'
        return
    }
    const movies = await res.json()
    const grid = document.getElementById('watchlist-grid')
    grid.innerHTML = ''

    if (movies.length === 0) {
        grid.innerHTML = '<p class="empty-msg">Votre liste est vide. Ajoutez des films depuis leur fiche.</p>'
        return
    }

    movies.forEach(m => {
        const card = document.createElement('div')
        card.className = `movie-card${m.watched ? ' watched' : ''}`
        card.innerHTML = `
            <img src="${m.poster_url || 'css/no-poster.png'}" alt="${m.title}" />
            <div class="movie-info">
                <h3>${m.title}</h3>
                <span>${m.year || ''}</span>
                ${!m.watched
                    ? `<button type="button" class="btn-watched" data-id="${m.movie_id}">Marquer vu</button>`
                    : '<span class="tag-vu">Vu ✓</span>'}
            </div>
        `
        card.querySelector('img').onclick = () => { window.location.href = `movie.html?id=${m.movie_id}` }
        const btn = card.querySelector('.btn-watched')
        if (btn) {
            btn.onclick = async (e) => {
                e.stopPropagation()
                await fetch(`${API}/watchlist/${m.movie_id}/watched`, {
                    method: 'PATCH',
                    credentials: 'include'
                })
                loadWatchlist()
            }
        }
        grid.appendChild(card)
    })
}

async function main() {
    const user = await initNav()
    if (!user) {
        window.location.href = 'login.html'
        return
    }
    loadWatchlist()
}

main()

const params = new URLSearchParams(window.location.search)
const movieId = params.get('id')
let selectedRating = 0
let userStatus = { in_watchlist: false, user_rating: null, watched: false }

async function loadUserStatus(user) {
    if (!user) return
    const res = await fetch(`${API}/movies/${movieId}/user-status`, { credentials: 'include' })
    if (res.ok) userStatus = await res.json()
}

function watchlistBtnLabel() {
    if (userStatus.watched) return '✓ Déjà vu'
    if (userStatus.in_watchlist) return '✓ Dans ma liste'
    return '+ Ma liste'
}

async function loadMovie(user) {
    const res = await fetch(`${API}/movies/${movieId}/details`)
    const movie = await res.json()

    document.title = `${movie.title} - Cinelog`

    if (movie.backdrop_url) {
        document.getElementById('backdrop').style.cssText = `
            position: fixed;
            top: 0; left: 0;
            width: 100%; height: 100%;
            background: url('${movie.backdrop_url}') center/cover no-repeat;
            opacity: 0.08;
            z-index: -1;
        `
    }

    const avgHtml = movie.review_count > 0
        ? `<span class="tag tag-community">★ ${parseFloat(movie.avg_rating).toFixed(1)}/5 (${movie.review_count} avis)</span>`
        : ''

    document.getElementById('movie-detail').innerHTML = `
        <div class="movie-header">
            <img src="${movie.poster_url || 'css/no-poster.png'}" alt="${movie.title}" />
            <div class="movie-meta">
                <h1>${movie.title}</h1>
                ${movie.tagline ? `<p class="tagline">${movie.tagline}</p>` : ''}
                <div class="movie-tags">
                    ${movie.year ? `<span class="tag">${movie.year}</span>` : ''}
                    ${movie.runtime ? `<span class="tag">${movie.runtime} min</span>` : ''}
                    ${movie.rating_tmdb ? `<span class="tag">TMDB ${movie.rating_tmdb.toFixed(1)}/10</span>` : ''}
                    ${avgHtml}
                </div>
                ${movie.genres?.length ? `<div class="genres">${movie.genres.map(g => `<span class="genre">${g}</span>`).join('')}</div>` : ''}
                ${movie.director ? `<p class="director">Réalisé par <strong>${movie.director}</strong></p>` : ''}
                <p class="description">${movie.description || ''}</p>
                ${movie.cast?.length ? `<p class="cast"><strong>Casting :</strong> ${movie.cast.join(', ')}</p>` : ''}
                ${user ? `
                    <div class="movie-actions">
                        <button type="button" id="btn-watchlist" class="${userStatus.in_watchlist ? 'btn-active' : ''}">${watchlistBtnLabel()}</button>
                        ${userStatus.in_watchlist && !userStatus.watched ? `<button type="button" id="btn-watched">Marquer comme vu</button>` : ''}
                    </div>
                ` : ''}
            </div>
        </div>
    `

    if (user) {
        document.getElementById('btn-watchlist').onclick = async () => {
            if (userStatus.in_watchlist) return
            const addRes = await fetch(`${API}/watchlist`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ movie_id: parseInt(movieId, 10) })
            })
            if (addRes.ok) {
                userStatus.in_watchlist = true
                await loadMovie(user)
            }
        }

        const btnWatched = document.getElementById('btn-watched')
        if (btnWatched) {
            btnWatched.onclick = async () => {
                const patchRes = await fetch(`${API}/watchlist/${movieId}/watched`, {
                    method: 'PATCH',
                    credentials: 'include'
                })
                if (patchRes.ok) {
                    userStatus.watched = true
                    await loadMovie(user)
                }
            }
        }

        const form = document.getElementById('review-form')
        form.style.display = 'block'
        document.getElementById('rated-notice')?.remove()
        if (userStatus.user_rating) {
            form.insertAdjacentHTML('afterbegin',
                `<p id="rated-notice" class="already-rated">Vous avez déjà noté ce film : ${userStatus.user_rating}/5</p>`)
            document.getElementById('btn-review').disabled = true
        } else {
            document.getElementById('btn-review').disabled = false
        }

        const updateVisuals = (ratingValue) => {
            document.getElementById('review-rating').value = ratingValue
            const display = document.getElementById('rating-display')
            if (display) display.textContent = `${ratingValue}/5`
            
            document.querySelectorAll('.star').forEach(s => {
                const sVal = parseInt(s.dataset.value, 10)
                s.classList.remove('active', 'half-active')
                
                if (ratingValue >= sVal) {
                    s.classList.add('active')
                } else if (ratingValue === sVal - 0.5) {
                    s.classList.add('half-active')
                }
            })
        }

        document.querySelectorAll('.star').forEach(star => {
            star.onmousemove = (e) => {
                if (userStatus.user_rating) return
                const rect = star.getBoundingClientRect()
                const isHalf = (e.clientX - rect.left) < (rect.width / 2)
                const val = parseInt(star.dataset.value, 10) - (isHalf ? 0.5 : 0)
                updateVisuals(val)
            }
            star.onmouseleave = () => {
                if (userStatus.user_rating) return
                updateVisuals(selectedRating)
            }
            star.onclick = (e) => {
                if (userStatus.user_rating) return
                const rect = star.getBoundingClientRect()
                const isHalf = (e.clientX - rect.left) < (rect.width / 2)
                selectedRating = parseInt(star.dataset.value, 10) - (isHalf ? 0.5 : 0)
                updateVisuals(selectedRating)
            }
        })

        document.getElementById('btn-review').onclick = async () => {
            if (userStatus.user_rating) return alert('Vous avez déjà noté ce film.')
            const content = document.getElementById('review-content').value
            const rating = document.getElementById('review-rating').value
            if (!rating || rating === '0') return alert('Mettez une note !')

            const reviewRes = await fetch(`${API}/reviews`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify({ movie_id: parseInt(movieId, 10), rating, content })
            })

            if (reviewRes.ok) {
                userStatus.user_rating = rating
                userStatus.watched = true
                userStatus.in_watchlist = true
                document.getElementById('review-content').value = ''
                selectedRating = 0
                const display = document.getElementById('rating-display')
                if(display) display.textContent = '0/5'
                document.querySelectorAll('.star').forEach(s => s.classList.remove('active', 'half-active'))
                loadReviews(user)
                await loadMovie(user)
            } else {
                const err = await reviewRes.json()
                alert(err.error || 'Erreur')
            }
        }
    }
}

async function loadReviews(user) {
    const res = await fetch(`${API}/reviews/movie/${movieId}`)
    const reviews = await res.json()
    const list = document.getElementById('reviews-list')
    list.innerHTML = ''

    if (reviews.length === 0) {
        list.innerHTML = '<p class="empty-msg">Aucun avis pour le moment.</p>'
        return
    }

    reviews.forEach(r => {
        const div = document.createElement('div')
        div.className = 'review-card'
        let deleteBtnHTML = ''
        if (user && user.id === r.user_id) {
            deleteBtnHTML = `<button type="button" class="btn-delete-review" data-id="${r.id}" style="float: right; font-size: 0.8rem; padding: 2px 6px; color: white; background: #e74c3c; border: none; border-radius: 4px; cursor: pointer;">Supprimer</button>`
        }
        const val = parseFloat(r.rating)
        const full = Math.floor(val)
        const hasHalf = (val - full) >= 0.5
        let starsHTML = ''
        for (let i = 1; i <= 5; i++) {
            if (i <= full) starsHTML += `<span style="color:var(--lb-star-on);">★</span>`
            else if (i === full + 1 && hasHalf) starsHTML += `<span style="display:inline-block; background:linear-gradient(90deg, var(--lb-star-on) 50%, var(--lb-star-off) 50%); -webkit-background-clip:text; -webkit-text-fill-color:transparent;">★</span>`
            else starsHTML += `<span style="color:var(--lb-star-off);">★</span>`
        }

        div.innerHTML = `
            <div class="review-header">
                ${deleteBtnHTML}
                <a href="profile.html?id=${r.user_id}" class="profile-link">${r.username}</a>
                <span>${starsHTML} <span style="font-size:0.9em; margin-left:4px; color:#aaa;">${r.rating}/5</span></span>
            </div>
            <p>${r.content || ''}</p>
        `
        list.appendChild(div)
    })

    list.querySelectorAll('.btn-delete-review').forEach(btn => {
        btn.onclick = async () => {
            if (confirm("Voulez-vous vraiment supprimer cet avis ?")) {
                const res = await fetch(`${API}/reviews/${btn.dataset.id}`, { method: 'DELETE', credentials: 'include' })
                if (res.ok) {
                    await loadReviews(user)
                    if (user) await loadUserStatus(user)
                    await loadMovie(user)
                } else {
                    alert("Erreur lors de la suppression")
                }
            }
        }
    })
}

async function main() {
    const user = await initNav()
    if (user) await loadUserStatus(user)
    await loadMovie(user)
    await loadReviews(user)
}

main()

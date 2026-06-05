const ADMIN = `${API}/admin`

let editingMovieId = null
let movieSearchTimeout = null

function showToast(msg, isError = false) {
    const toast = document.getElementById('admin-toast')
    toast.textContent = msg
    toast.className = isError ? 'admin-toast admin-toast-error' : 'admin-toast admin-toast-success'
    toast.style.display = 'block'
    setTimeout(() => { toast.style.display = 'none' }, 3500)
}

async function adminFetch(path, options = {}) {
    const res = await fetch(`${ADMIN}${path}`, { headers: getAuthHeader(), ...options })
    const data = res.ok ? await res.json().catch(() => ({})) : await res.json().catch(() => ({ error: 'erreur' }))
    if (!res.ok) throw new Error(data.error || 'erreur serveur')
    return data
}

async function loadStats() {
    const stats = await adminFetch('/stats')
    document.getElementById('admin-stats').innerHTML = `
        <div class="admin-stat-card"><span class="admin-stat-num">${stats.users}</span><span class="admin-stat-label">Utilisateurs</span></div>
        <div class="admin-stat-card"><span class="admin-stat-num">${stats.movies}</span><span class="admin-stat-label">Films</span></div>
        <div class="admin-stat-card"><span class="admin-stat-num">${stats.reviews}</span><span class="admin-stat-label">Avis</span></div>
        <div class="admin-stat-card"><span class="admin-stat-num">${stats.watchlist_entries}</span><span class="admin-stat-label">Listes</span></div>
        <div class="admin-stat-card"><span class="admin-stat-num">${stats.follows}</span><span class="admin-stat-label">Abonnements</span></div>
    `
}

function renderMoviesTable(movies) {
    const wrap = document.getElementById('movies-list')
    if (movies.length === 0) {
        wrap.innerHTML = '<p class="empty-msg">Aucun film trouvé.</p>'
        return
    }
    wrap.innerHTML = `
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Titre</th>
                    <th>Année</th>
                    <th>Avis</th>
                    <th>Note moy.</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${movies.map(m => `
                    <tr data-id="${m.id}">
                        <td><a href="movie.html?id=${m.id}" target="_blank">${m.title}</a></td>
                        <td>${m.year || '—'}</td>
                        <td>${m.review_count || 0}</td>
                        <td>${m.review_count > 0 ? `${parseFloat(m.avg_rating).toFixed(1)}/5` : '—'}</td>
                        <td class="admin-actions">
                            <button type="button" class="btn-sm btn-edit" data-id="${m.id}">Modifier</button>
                            <button type="button" class="btn-sm btn-danger" data-id="${m.id}">Supprimer</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `
    wrap.querySelectorAll('.btn-edit').forEach(btn => {
        btn.onclick = () => startEditMovie(parseInt(btn.dataset.id, 10), movies)
    })
    wrap.querySelectorAll('.btn-danger').forEach(btn => {
        btn.onclick = () => deleteMovie(parseInt(btn.dataset.id, 10))
    })
}

async function loadMovies(q = '') {
    const path = q ? `/movies?q=${encodeURIComponent(q)}` : '/movies'
    const movies = await adminFetch(path)
    renderMoviesTable(movies)
}

function startEditMovie(id, movies) {
    const m = movies.find(x => x.id === id)
    if (!m) return
    editingMovieId = id
    document.getElementById('title').value = m.title || ''
    document.getElementById('year').value = m.year || ''
    document.getElementById('director').value = m.director || ''
    document.getElementById('description').value = m.description || ''
    document.getElementById('poster_url').value = m.poster_url || ''
    document.getElementById('btn-add').textContent = 'Enregistrer'
    document.querySelector('.admin-form h3').textContent = `Modifier : ${m.title}`
    window.scrollTo({ top: 0, behavior: 'smooth' })
}

function resetMovieForm() {
    editingMovieId = null
    document.getElementById('title').value = ''
    document.getElementById('year').value = ''
    document.getElementById('director').value = ''
    document.getElementById('description').value = ''
    document.getElementById('poster_url').value = ''
    document.getElementById('btn-add').textContent = 'Ajouter'
    document.querySelector('.admin-form h3').textContent = 'Ajouter un film'
    document.getElementById('movie-form-error').style.display = 'none'
}

async function saveMovie() {
    const body = {
        title: document.getElementById('title').value.trim(),
        year: document.getElementById('year').value || null,
        director: document.getElementById('director').value.trim() || null,
        description: document.getElementById('description').value.trim() || null,
        poster_url: document.getElementById('poster_url').value.trim() || null
    }
    if (!body.title) {
        const err = document.getElementById('movie-form-error')
        err.textContent = 'Le titre est obligatoire.'
        err.style.display = 'block'
        return
    }

    try {
        if (editingMovieId) {
            await fetch(`${API}/movies/${editingMovieId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(body)
            }).then(async r => {
                if (!r.ok) throw new Error((await r.json()).error)
            })
            showToast('Film mis à jour.')
        } else {
            await fetch(`${API}/movies`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(body)
            }).then(async r => {
                if (!r.ok) throw new Error((await r.json()).error)
            })
            showToast('Film ajouté.')
        }
        resetMovieForm()
        await loadMovies()
        await loadStats()
    } catch (e) {
        const err = document.getElementById('movie-form-error')
        err.textContent = e.message
        err.style.display = 'block'
    }
}

async function deleteMovie(id) {
    if (!confirm('Supprimer ce film et tous ses avis associés ?')) return
    try {
        await fetch(`${API}/movies/${id}`, { method: 'DELETE', headers: getAuthHeader() })
            .then(async r => { if (!r.ok) throw new Error((await r.json()).error) })
        showToast('Film supprimé.')
        await loadMovies(document.getElementById('search-movies').value.trim())
        await loadStats()
    } catch (e) {
        showToast(e.message, true)
    }
}

function renderReviewsTable(reviews) {
    const wrap = document.getElementById('reviews-list')
    if (reviews.length === 0) {
        wrap.innerHTML = '<p class="empty-msg">Aucun avis.</p>'
        return
    }
    wrap.innerHTML = `
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Utilisateur</th>
                    <th>Film</th>
                    <th>Note</th>
                    <th>Commentaire</th>
                    <th>Date</th>
                    <th></th>
                </tr>
            </thead>
            <tbody>
                ${reviews.map(r => `
                    <tr>
                        <td><a href="profile.html?id=${r.user_id}" target="_blank">${r.username}</a></td>
                        <td><a href="movie.html?id=${r.movie_id}" target="_blank">${r.movie_title}</a></td>
                        <td>${r.rating}/5</td>
                        <td class="admin-comment">${(r.content || '').slice(0, 80)}${(r.content || '').length > 80 ? '…' : ''}</td>
                        <td>${new Date(r.created_at).toLocaleDateString('fr-FR')}</td>
                        <td><button type="button" class="btn-sm btn-danger" data-review="${r.id}">Supprimer</button></td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `
    wrap.querySelectorAll('[data-review]').forEach(btn => {
        btn.onclick = () => deleteReview(parseInt(btn.dataset.review, 10))
    })
}

async function loadReviews() {
    const reviews = await adminFetch('/reviews')
    renderReviewsTable(reviews)
}

async function deleteReview(id) {
    if (!confirm('Supprimer cet avis ?')) return
    try {
        await adminFetch(`/reviews/${id}`, { method: 'DELETE' })
        showToast('Avis supprimé.')
        await loadReviews()
        await loadStats()
    } catch (e) {
        showToast(e.message, true)
    }
}

function renderUsersTable(users) {
    const wrap = document.getElementById('users-list')
    wrap.innerHTML = `
        <table class="admin-table">
            <thead>
                <tr>
                    <th>Pseudo</th>
                    <th>Email</th>
                    <th>Rôle</th>
                    <th>Avis</th>
                    <th>Liste</th>
                    <th>Inscrit le</th>
                    <th>Actions</th>
                </tr>
            </thead>
            <tbody>
                ${users.map(u => `
                    <tr>
                        <td><a href="profile.html?id=${u.id}" target="_blank">${u.username}</a></td>
                        <td>${u.email}</td>
                        <td>
                            <select class="role-select" data-id="${u.id}" data-role="${u.role}">
                                <option value="user" ${u.role === 'user' ? 'selected' : ''}>user</option>
                                <option value="admin" ${u.role === 'admin' ? 'selected' : ''}>admin</option>
                            </select>
                        </td>
                        <td>${u.review_count}</td>
                        <td>${u.watchlist_count}</td>
                        <td>${new Date(u.created_at).toLocaleDateString('fr-FR')}</td>
                        <td>
                            <button type="button" class="btn-sm btn-danger btn-delete-user" data-id="${u.id}">Supprimer</button>
                        </td>
                    </tr>
                `).join('')}
            </tbody>
        </table>
    `
    wrap.querySelectorAll('.role-select').forEach(sel => {
        sel.onchange = async () => {
            try {
                await adminFetch(`/users/${sel.dataset.id}/role`, {
                    method: 'PATCH',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ role: sel.value })
                })
                showToast('Rôle mis à jour.')
            } catch (e) {
                showToast(e.message, true)
                sel.value = sel.dataset.role
            }
        }
    })
    wrap.querySelectorAll('.btn-delete-user').forEach(btn => {
        btn.onclick = () => deleteUser(parseInt(btn.dataset.id, 10))
    })
}

async function loadUsers() {
    const users = await adminFetch('/users')
    renderUsersTable(users)
}

async function deleteUser(id) {
    if (!confirm('Supprimer cet utilisateur et toutes ses données ?')) return
    try {
        await adminFetch(`/users/${id}`, { method: 'DELETE' })
        showToast('Utilisateur supprimé.')
        await loadUsers()
        await loadStats()
    } catch (e) {
        showToast(e.message, true)
    }
}

function initTabs() {
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.onclick = () => {
            document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'))
            document.querySelectorAll('.admin-panel').forEach(p => p.style.display = 'none')
            tab.classList.add('active')
            document.getElementById(`panel-${tab.dataset.panel}`).style.display = 'block'
        }
    })
}

async function main() {
    const user = await initNav()
    if (!user || user.role !== 'admin') {
        window.location.href = 'index.html'
        return
    }

    initTabs()
    document.getElementById('btn-add').onclick = saveMovie
    document.getElementById('search-movies').oninput = (e) => {
        clearTimeout(movieSearchTimeout)
        const q = e.target.value.trim()
        movieSearchTimeout = setTimeout(() => loadMovies(q), 300)
    }

    try {
        await loadStats()
        await loadMovies()
        await loadReviews()
        await loadUsers()
    } catch (e) {
        showToast(e.message, true)
    }
}

main()

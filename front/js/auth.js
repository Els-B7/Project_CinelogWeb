let BACK_ORIGIN = '';
let API = '/api';

if (window.location.protocol === 'file:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    BACK_ORIGIN = 'http://localhost:4000';
    API = 'http://localhost:4000/api';
}

async function fetchUser() {
    try {
        let res = await fetch(`${API}/auth/me`, { 
            credentials: 'include'
        })
        
        if (res.status === 401 || res.status === 403) {
            const refreshRes = await fetch(`${API}/auth/refresh`, { 
                method: 'POST',
                credentials: 'include'
            })
            
            if (refreshRes.ok) {
                res = await fetch(`${API}/auth/me`, { 
                    credentials: 'include'
                })
            }
        }
        
        if (!res.ok) return null
        const user = await res.json()
        localStorage.setItem('user', JSON.stringify(user)) // cache pour l'affichage UI
        return user
    } catch {
        return null
    }
}

function updateNav(user) {
    const loginBtn = document.getElementById('link-login')
    const userWrap = document.getElementById('nav-user-wrap')
    const linkUser = document.getElementById('link-user')
    const avatar = document.getElementById('nav-avatar')

    if (!user) {
        loginBtn?.style.setProperty('display', 'inline-flex')
        loginBtn && (loginBtn.textContent = '+ Connexion')
        userWrap?.style.setProperty('display', 'none')
        document.getElementById('btn-logout')?.style.setProperty('display', 'none')
        document.getElementById('link-admin')?.style.setProperty('display', 'none')
        return
    }

    loginBtn?.style.setProperty('display', 'none')
    if (userWrap && linkUser) {
        userWrap.style.display = 'inline-flex'
        userWrap.href = `profile.html?id=${user.id}`
        linkUser.textContent = user.username
        if (avatar) avatar.textContent = user.username[0].toUpperCase()
    }
    const btnLogout = document.getElementById('btn-logout')
    if (btnLogout) {
        btnLogout.style.display = 'inline'
        btnLogout.onclick = logout
    }
    if (user.role === 'admin') {
        document.getElementById('link-admin')?.style.setProperty('display', 'inline')
    }
}

async function logout() {
    try {
        await fetch(`${API}/auth/logout`, { 
            method: 'POST', 
            credentials: 'include' 
        })
    } catch {}
    localStorage.removeItem('user')
    window.location.href = 'login.html'
}

async function initNav() {
    const user = await fetchUser()
    updateNav(user)
    return user
}

function getWsUrl() {
    if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
        return 'ws://' + window.location.host + '/ws';
    }
    return 'wss://cinelog-api-wudw.onrender.com';
}

// Global Search Navbar Feature
document.addEventListener('DOMContentLoaded', () => {
    // Correction du comportement du logo Cinelog
    const brandLink = document.querySelector('.lb-brand');
    if (brandLink) {
        brandLink.addEventListener('click', (e) => {
            // Si on est déjà sur l'accueil, on empêche le rafraîchissement et on remonte en haut
            const path = window.location.pathname;
            if (path.endsWith('index.html') || path === '/' || path === '') {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
            }
        });
    }

    const navSearchBtn = document.getElementById('nav-search');
    if (navSearchBtn) {
        navSearchBtn.addEventListener('click', (e) => {
            e.preventDefault();
            
            if (document.getElementById('global-search-container')) {
                document.getElementById('global-search-container').remove();
                return;
            }

            const container = document.createElement('div');
            container.id = 'global-search-container';
            container.innerHTML = `
                <div class="global-search-overlay"></div>
                <div class="global-search-box">
                    <input type="text" id="global-search-input" placeholder="Films, membres..." autocomplete="off">
                    <div id="global-search-results"></div>
                </div>
            `;
            document.body.appendChild(container);

            const input = document.getElementById('global-search-input');
            const results = document.getElementById('global-search-results');
            input.focus();

            container.querySelector('.global-search-overlay').addEventListener('click', () => container.remove());

            let timeout;
            input.addEventListener('input', (e) => {
                clearTimeout(timeout);
                const q = e.target.value.trim();
                if (q.length < 2) {
                    results.innerHTML = '';
                    return;
                }
                
                timeout = setTimeout(async () => {
                    results.innerHTML = '<div class="g-loading">Recherche en cours...</div>';
                    try {
                        const [moviesRes, usersRes] = await Promise.all([
                            fetch(`${API}/movies/search?q=${encodeURIComponent(q)}`),
                            fetch(`${API}/users/search?q=${encodeURIComponent(q)}`)
                        ]);
                        
                        const movies = moviesRes.ok ? await moviesRes.json() : [];
                        const users = usersRes.ok ? await usersRes.json() : [];

                        let html = '';
                        
                        if (movies.length > 0) {
                            html += '<div class="g-section-title">Films</div>';
                            movies.slice(0, 5).forEach(m => {
                                html += `<a href="movie.html?id=${m.id}" class="g-res-item">
                                    <img src="${m.poster_url || 'https://via.placeholder.com/30x45'}" class="g-res-img">
                                    <div class="g-res-info">
                                        <div class="g-res-title">${m.title}</div>
                                        <div class="g-res-sub">${m.year}</div>
                                    </div>
                                </a>`;
                            });
                        }

                        if (users.length > 0) {
                            html += '<div class="g-section-title">Membres</div>';
                            users.slice(0, 3).forEach(u => {
                                html += `<a href="profile.html?id=${u.id}" class="g-res-item">
                                    <div class="g-res-avatar">${u.username[0].toUpperCase()}</div>
                                    <div class="g-res-info">
                                        <div class="g-res-title">${u.username}</div>
                                        <div class="g-res-sub">${u.followers || 0} abonnés</div>
                                    </div>
                                </a>`;
                            });
                        }

                        if (movies.length === 0 && users.length === 0) {
                            html = '<div class="g-loading">Aucun résultat</div>';
                        }

                        results.innerHTML = html;
                    } catch (err) {
                        results.innerHTML = '<div class="g-loading">Erreur de recherche</div>';
                    }
                }, 300);
            });
        });
    }
});

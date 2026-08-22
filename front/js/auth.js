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
        document.getElementById('link-watchlist')?.style.setProperty('display', 'none')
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
    document.getElementById('link-watchlist')?.style.setProperty('display', 'inline')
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

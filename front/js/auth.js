// Le front et le back sont servis sur la même origine via le reverse-proxy nginx
// (https://localhost -> /api/ proxifié vers le back). On utilise donc des chemins
// relatifs : pas de cross-origin, pas de mixed-content HTTPS->HTTP, cookies envoyés.
const API = '/api'

async function fetchUser() {
    try {
        const token = localStorage.getItem('access_token')
        if (!token) return null
        
        let res = await fetch(`${API}/auth/me`, { 
            headers: { 'Authorization': `Bearer ${token}` }
        })
        
        if (res.status === 403) {
            const refreshToken = localStorage.getItem('refresh_token')
            if (!refreshToken) return null
            
            const refreshRes = await fetch(`${API}/auth/refresh`, { 
                method: 'POST',
                headers: { 'Authorization': `Bearer ${refreshToken}` }
            })
            
            if (refreshRes.ok) {
                const data = await refreshRes.json()
                localStorage.setItem('access_token', data.access_token)
                localStorage.setItem('refresh_token', data.refresh_token)
                
                res = await fetch(`${API}/auth/me`, { 
                    headers: { 'Authorization': `Bearer ${data.access_token}` }
                })
            }
        }
        
        if (!res.ok) return null
        return await res.json()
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
    localStorage.removeItem('access_token')
    localStorage.removeItem('refresh_token')
    localStorage.removeItem('user')
    window.location.href = 'login.html'
}

async function initNav() {
    const user = await fetchUser()
    updateNav(user)
    return user
}

function getWsUrl() {
    const proto = location.protocol === 'https:' ? 'wss' : 'ws'
    return `${proto}://${location.host}/ws`
}

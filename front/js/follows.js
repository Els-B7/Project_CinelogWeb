const params = new URLSearchParams(window.location.search)
const userId = params.get('id')
const type = params.get('type') || 'followers'

const labels = {
    followers: 'Abonnés',
    following: 'Abonnements'
}

async function main() {
    if (!userId) {
        window.location.href = 'index.html'
        return
    }

    await initNav()

    document.getElementById('back-profile').href = `profile.html?id=${userId}`

    const profileRes = await fetch(`${API}/users/${userId}`)
    const profile = profileRes.ok ? await profileRes.json() : { username: 'Utilisateur' }

    document.title = `${labels[type]} — ${profile.username} - Cinelog`
    document.getElementById('page-title').textContent = `${labels[type]} de ${profile.username}`

    const endpoint = type === 'following' ? 'following' : 'followers'
    const res = await fetch(`${API}/users/${userId}/${endpoint}`)
    const users = res.ok ? await res.json() : []
    const list = document.getElementById('user-list')
    list.innerHTML = ''

    if (users.length === 0) {
        list.innerHTML = '<p class="empty-msg">Aucun membre pour le moment.</p>'
        return
    }

    users.forEach(u => {
        const row = document.createElement('a')
        row.href = `profile.html?id=${u.id}`
        row.className = 'user-row'
        row.innerHTML = `
            <span class="user-row-avatar">${u.username[0].toUpperCase()}</span>
            <span class="user-row-name">${u.username}</span>
        `
        list.appendChild(row)
    })
}

main()

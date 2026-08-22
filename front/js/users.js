let searchTimeout = null

function renderUsers(users) {
    const list = document.getElementById('user-list')
    list.innerHTML = ''

    if (users.length === 0) {
        list.innerHTML = '<p class="empty-msg">Aucun membre trouvé.</p>'
        return
    }

    users.forEach(u => {
        const row = document.createElement('a')
        row.href = `profile.html?id=${u.id}`
        row.className = 'user-row'
        row.innerHTML = `
            <span class="user-row-avatar">${u.username[0].toUpperCase()}</span>
            <span class="user-row-name">${u.username}</span>
            <span class="user-row-meta">${u.followers} abonné${u.followers !== 1 ? 's' : ''}</span>
        `
        list.appendChild(row)
    })
}

async function main() {
    const currentUser = await initNav()

    async function loadDefaultUsers() {
        try {
            const res = await fetch(`${API}/users/all`)
            if (res.ok) {
                const users = await res.json()
                renderUsers(users.filter(u => !currentUser || u.id !== currentUser.id))
            }
        } catch (err) {
            console.error(err)
        }
    }

    document.getElementById('search-users').oninput = (e) => {
        clearTimeout(searchTimeout)
        const q = e.target.value.trim()
        if (q.length < 2) {
            loadDefaultUsers()
            return
        }
        searchTimeout = setTimeout(async () => {
            const res = await fetch(`${API}/users/search?q=${encodeURIComponent(q)}`)
            const users = res.ok ? await res.json() : []
            renderUsers(users.filter(u => !currentUser || u.id !== currentUser.id))
        }, 300)
    }

    loadDefaultUsers()
}

main()

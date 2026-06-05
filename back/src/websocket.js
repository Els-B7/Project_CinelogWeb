const { WebSocketServer } = require('ws')

const clients = new Set()

function initWebSocket(server) {
    const wss = new WebSocketServer({ server })

    wss.on('connection', (ws) => {
        clients.add(ws)

        ws.on('close', () => {
            clients.delete(ws)
        })
    })
}

function broadcast(data) {
    const msg = JSON.stringify(data)
    for (const client of clients) {
        if (client.readyState === 1) {
            client.send(msg)
        }
    }
}

module.exports = { initWebSocket, broadcast }
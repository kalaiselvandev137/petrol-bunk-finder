import 'dotenv/config' // must be first so every module sees .env
import http from 'http'
import app, { allowedOrigins } from './src/app.js'
import db from './src/config/db.js'
import { ensureSeedV2 } from './src/seed/seedV2.js'
import { initSocket } from './src/socket/index.js'
import { startScheduler } from './src/services/v2/scheduler.js'

const PORT = process.env.PORT || process.env.Port || 5000

// v2: default roles, menus & dropdown masters
db.once('open', async () => { await ensureSeedV2(); startScheduler() })

// v2.1: one HTTP server shared by Express + socket.io
const server = http.createServer(app)
initSocket(server, allowedOrigins)

server.listen(PORT, () => console.log(`Server listening on ${PORT}`))

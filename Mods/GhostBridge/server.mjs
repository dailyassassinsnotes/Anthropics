import { createServer } from 'node:http'
import { randomBytes, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { available, providers, improve, GhostError } from './engine.mjs'
const port = Number(process.env.GHOST_PORT || '4175')
if (!Number.isInteger(port) || port < 1024 || port > 65535) throw new Error('Choose a valid GHOST_PORT (1024–65535).')
const host = '127.0.0.1:' + port
const origin = 'http://' + host
const token = randomBytes(32).toString('hex')
const config = providers(process.env)
const assets = new Map([
  ['/', ['text/html; charset=utf-8', 'index.html']],
  ['/style.css', ['text/css; charset=utf-8', 'style.css']],
  ['/app.mjs', ['text/javascript; charset=utf-8', 'app.mjs']],
].map(([route, [type, name]]) => [route, { type, body: readFileSync(new URL(name, import.meta.url)) }]))
let busy = false
const send = (res, status, value) => { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(value)) }
const isToken = value => typeof value === 'string' && value.length === token.length && timingSafeEqual(Buffer.from(value), Buffer.from(token))
const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
  if (req.headers.host !== host) return send(res, 403, { error: 'Invalid local host.' })
  if (req.method === 'GET' && assets.has(req.url)) {
    const asset = assets.get(req.url); res.writeHead(200, { 'Content-Type': asset.type }); return res.end(asset.body)
  }
  if (req.method === 'GET' && req.url === '/config') return send(res, 200, { providers: available(config), token })
  if (req.method !== 'POST' || req.url !== '/improve') return send(res, 404, { error: 'Not found.' })
  if (req.headers.origin !== origin || !isToken(req.headers['x-ghost-token']) || req.headers['content-type'] !== 'application/json') return send(res, 403, { error: 'Invalid local request.' })
  if (busy) return send(res, 409, { error: 'Ghost is already improving a prompt.' })
  busy = true
  try {
    let size = 0, chunks = []
    for await (const chunk of req) {
      size += chunk.length
      if (size > 250_000) throw new GhostError('Request too large.')
      chunks.push(chunk)
    }
    let payload
    try { payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) } catch { throw new GhostError('Invalid request.') }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) throw new GhostError('Invalid request.')
    const result = await improve(payload, config)
    send(res, 200, result)
  } catch (e) {
    send(res, 400, { error: e instanceof GhostError ? e.message : 'Ghost could not complete the request. Original draft unchanged.' })
  } finally { busy = false }
})
server.requestTimeout = 270_000
server.listen(port, '127.0.0.1', () => console.log('Ghost Bridge: ' + origin))

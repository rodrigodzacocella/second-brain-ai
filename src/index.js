import { Notion, Problem } from './notion.js'
import { run, safeError } from './assistant.js'
import { Model } from './model.js'

const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
const error = (speech, status) => json({ status: 'error', speech }, status)
const id =
  /^(?:siri-[0-9]{8}-[0-9]{8}|[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12})$/i
async function readBody(request) {
  if (
    !request.headers
      .get('content-type')
      ?.toLowerCase()
      .startsWith('application/json')
  )
    throw new Problem('Envía un diccionario JSON.')
  const reader = request.body?.getReader()
  if (!reader) throw new Problem('Falta la instrucción.')
  const decoder = new TextDecoder()
  let raw = '',
    size = 0
  while (true) {
    const { value, done } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > 12000) {
      await reader.cancel()
      throw new Problem('La instrucción es demasiado larga.')
    }
    raw += decoder.decode(value, { stream: true })
  }
  const b = JSON.parse(raw + decoder.decode())
  if (typeof b?.text === 'string' && !b.text.trim())
    throw new Problem('No he recibido texto. Vuelve a llamar a Jarvis y dime qué necesitas.')
  if (
    !id.test(b?.request_id) ||
    typeof b.text !== 'string' ||
    b.text.length > 1800 ||
    (b.reply_to && !id.test(b.reply_to))
  )
    throw new Problem('Revisa el texto y el identificador de la petición.')
  return {
    text: b.text.trim(),
    request_id: b.request_id.toLowerCase(),
    reply_to: b.reply_to?.toLowerCase() || undefined,
  }
}
async function authorized(request, env) {
  if (!env.ASSISTANT_TOKEN || env.ASSISTANT_TOKEN.length < 32) return false
  const hash = (value) =>
    crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  const [a, b] = await Promise.all([
    hash(request.headers.get('authorization') || ''),
    hash('Bearer ' + env.ASSISTANT_TOKEN),
  ])
  return crypto.subtle.timingSafeEqual(a, b)
}
export default {
  async fetch(request, env) {
    const { pathname, protocol } = new URL(request.url)
    if (pathname === '/health' && request.method === 'GET')
      return json({ status: 'ok' })
    if (pathname !== '/v1/commands' || request.method !== 'POST')
      return error('Ruta desconocida.', 404)
    if (
      protocol !== 'https:' &&
      !['localhost', '127.0.0.1'].includes(new URL(request.url).hostname)
    )
      return error('Utiliza HTTPS.', 400)
    if (!(await authorized(request, env)))
      return error('Revisa el token personal.', 401)
    if (!(await env.LIMIT.limit({ key: 'commands' })).success)
      return error('Espera un minuto antes de repetir.', 429)
    let body
    try {
      body = await readBody(request)
    } catch (e) {
      return error(
        e instanceof Problem ? e.message : 'Petición JSON no válida.',
        400,
      )
    }
    return env.SERIAL.get(env.SERIAL.idFromName('personal')).fetch(
      'https://internal/command',
      { method: 'POST', body: JSON.stringify(body) },
    )
  },
}
export class AssistantQueue {
  constructor(state, env) {
    this.env = env
    this.cache = new Map()
    this.tail = Promise.resolve()
    this.waiting = 0
  }
  async fetch(request) {
    if (this.waiting >= 3)
      return error('Ya estoy atendiendo otras peticiones.', 429)
    const body = await request.json()
    this.waiting++
    const task = this.tail.then(async () =>
      run(
        body,
        this.env,
        await new Notion(this.env, this.cache).locate(),
        new Model(this.env),
      ),
    )
    this.tail = task.catch(() => {})
    try {
      return json(await task)
    } catch (e) {
      return error(safeError(e), 502)
    } finally {
      this.waiting--
    }
  }
}

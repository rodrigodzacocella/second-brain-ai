import { PREFIX, MEMORY, rich } from './template.js'

export class Problem extends Error {}
export const plain = (parts) =>
  (parts || []).map((p) => p.plain_text ?? p.text?.content ?? '').join('')
export const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
const uuid = /(?:[a-f0-9]{32}|[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$/i
export function rootId(value) {
  const id = (value || '').split(/[?#]/)[0].replace(/\/$/, '').match(uuid)?.[0]
  if (!id)
    throw new Problem('Revisa la URL de la página principal en Cloudflare.')
  return id.replaceAll('-', '')
}
const kinds = [
  'title',
  'rich_text',
  'select',
  'status',
  'date',
  'number',
  'checkbox',
  'multi_select',
]
export function readFields(page) {
  const fields = {}
  for (const [key, p] of Object.entries(page.properties)) {
    if (!kinds.includes(p.type)) continue
    let value = p[p.type]
    if (['title', 'rich_text'].includes(p.type)) value = plain(value)
    if (['select', 'status'].includes(p.type)) value = value?.name
    if (p.type === 'date') value = value?.start
    if (p.type === 'multi_select') value = value.map((x) => x.name)
    if (value != null && value !== '') fields[key] = value
  }
  return fields
}
export function encode(p, value) {
  if (!p || !kinds.includes(p.type))
    throw new Problem('La propiedad indicada no está habilitada.')
  const type = p.type
  const invalid = () => {
    throw new Problem('Revisa el valor del campo ' + (p.name || type) + '.')
  }
  if (type === 'number') {
    if (!Number.isFinite(value)) invalid()
  } else if (type === 'checkbox') {
    if (typeof value !== 'boolean') invalid()
  } else if (type === 'multi_select') {
    if (
      !Array.isArray(value) ||
      value.length > 12 ||
      !value.every((v) => p[type].options.some((o) => o.name === v))
    )
      invalid()
    value = value.map((name) => ({ name }))
  } else {
    if (typeof value !== 'string' || !value.trim() || value.length > 2000)
      invalid()
    if (['title', 'rich_text'].includes(type)) value = rich(value)
    if (['status', 'select'].includes(type)) {
      if (!p[type].options.some((o) => o.name === value)) invalid()
      value = { name: value }
    }
    if (type === 'date') {
      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
        !Number.isFinite(Date.parse(value)) ||
        new Date(value).toISOString().slice(0, 10) !== value
      )
        invalid()
      value = { start: value }
    }
  }
  return { [type]: value }
}
export class Notion {
  constructor(env, cache = new Map()) {
    this.root = env.NOTION_PAGE ? rootId(env.NOTION_PAGE) : null
    this.token = env.NOTION_TOKEN
    this.cache = cache
    this.next = 0
  }
  async api(path, method = 'GET', body) {
    await pause(Math.max(0, this.next - Date.now()))
    this.next = Date.now() + 345
    for (let attempt = 0; attempt < 2; attempt++) {
      const r = await fetch('https://api.notion.com/v1/' + path, {
        method,
        headers: {
          Authorization: 'Bearer ' + this.token,
          'Notion-Version': '2026-03-11',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(10000),
      })
      if (r.ok) return r.json()
      if (r.status === 429 && !attempt) {
        const seconds = Number(r.headers.get('Retry-After') || 1)
        if (seconds <= 3) {
          await pause(seconds * 1000)
          continue
        }
      }
      throw new Problem(
        [401, 403, 404].includes(r.status)
          ? 'Comprueba la conexión y los permisos de Notion.'
          : 'Notion ha devuelto un error (' +
            r.status +
            '). Comprueba el registro.',
      )
    }
  }
  async locate() {
    if (this.root) return this
    const response = await this.api('search', 'POST', {
      query: 'Segundo cerebro',
      filter: { property: 'object', value: 'page' },
      page_size: 50,
    })
    const matches = response.results.filter((p) => {
      const title = Object.values(p.properties || {}).find(
        (v) => v.type === 'title',
      )
      return plain(title?.title).trim().toLowerCase() === 'segundo cerebro'
    })
    if (matches.length !== 1 || response.has_more)
      throw new Problem(
        'Conecta una única página llamada Segundo cerebro o configura NOTION_PAGE con su enlace.',
      )
    this.root = rootId(matches[0].id)
    return this
  }
  async children() {
    const response = await this.api(
      'blocks/' + this.root + '/children?page_size=100',
    )
    if (response.has_more)
      throw new Problem(
        'Deja como máximo cien bloques directamente en el panel.',
      )
    return response.results
  }
  database(name, emoji, description, properties) {
    return this.api('databases', 'POST', {
      parent: { type: 'page_id', page_id: this.root },
      is_inline: name === PREFIX + 'Tareas',
      title: rich(name),
      description: rich(description),
      icon: { type: 'emoji', emoji },
      initial_data_source: { properties },
    })
  }
  async catalog() {
    const children = (await this.children()).filter(
      (b) =>
        b.type === 'child_database' &&
        (b.child_database.title.startsWith(PREFIX) ||
          b.child_database.title === MEMORY),
    )
    if (children.length > 16)
      throw new Problem('Habilita como máximo quince secciones y la memoria.')
    const sources = []
    for (const b of children) {
      let entry = this.cache.get(b.id)
      if (!entry || entry.expires < Date.now()) {
        const db = await this.api('databases/' + b.id)
        if (
          db.data_sources.length !== 1 ||
          db.parent.page_id?.replaceAll('-', '') !== this.root
        )
          continue
        entry = {
          db: b.id,
          id: db.data_sources[0].id,
          purpose: plain(db.description).slice(0, 240),
          expires: Date.now() + 60000,
        }
        this.cache.set(b.id, entry)
      }
      const name = b.child_database.title.replace(/^IA · /, '')
      if (sources.some((s) => s.name === name))
        throw new Problem('Hay dos secciones con el mismo nombre.')
      sources.push({
        ...entry,
        name,
        internal: b.child_database.title === MEMORY,
      })
    }
    return sources
  }
  async schema(s) {
    const entry = this.cache.get(s.db)
    if (!entry.schema)
      entry.schema = (await this.api('data_sources/' + s.id)).properties
    return entry.schema
  }
  query(s, args) {
    return this.api('data_sources/' + s.id + '/query', 'POST', args)
  }
  create(s, properties) {
    return this.api('pages', 'POST', {
      parent: { type: 'data_source_id', data_source_id: s.id },
      properties,
    })
  }
  patch(id, body) {
    return this.api('pages/' + id, 'PATCH', body)
  }
  async record(id, source) {
    const row = await this.api('pages/' + id)
    if (row.parent.data_source_id !== source.id || row.in_trash)
      throw new Problem('El registro cambió de sección o se archivó.')
    return row
  }
}
export function describe(schema) {
  return Object.fromEntries(
    Object.entries(schema)
      .filter(([, p]) => kinds.includes(p.type))
      .map(([k, p]) => [
        k,
        p[p.type]?.options ? p[p.type].options.map((o) => o.name) : p.type,
      ]),
  )
}

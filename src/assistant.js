import { initialize, MEMORY, rich } from './template.js'
import { Problem, describe, plain } from './notion.js'
import { prepare, apply, Clarify } from './actions.js'

const lifetime = 20 * 60000
export const safeError = (e) =>
  e instanceof Problem
    ? e.message
    : 'Se interrumpió la petición. Comprueba Notion antes de repetirla.'
const reply = (status, speech, extra = {}) => ({ status, speech, ...extra })
const encoder = new TextEncoder()
const hex = (bytes) =>
  Array.from(new Uint8Array(bytes), (x) =>
    x.toString(16).padStart(2, '0'),
  ).join('')
async function memoryKey(secret) {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  )
}
async function memoryData(row, key) {
  let envelope
  try {
    envelope = JSON.parse(plain(row.properties.Datos?.rich_text))
  } catch {
    return null
  }
  const { payload, signature } = envelope || {}
  if (typeof payload !== 'string') return null
  if (!/^[0-9a-f]{64}$/.test(signature || '')) return null
  const bytes = Uint8Array.from(signature.match(/../g), (v) => parseInt(v, 16))
  if (
    !(await crypto.subtle.verify('HMAC', key, bytes, encoder.encode(payload)))
  )
    return null
  return JSON.parse(payload)
}
async function dataProperty(data, key) {
  const payload = JSON.stringify(data)
  const signature = hex(
    await crypto.subtle.sign('HMAC', key, encoder.encode(payload)),
  )
  const serialized = JSON.stringify({ payload, signature })
  if (serialized.length > 65000)
    throw new Problem('Divide la petición en partes más pequeñas.')
  return {
    rich_text: Array.from(
      serialized.matchAll(/[\s\S]{1,1800}/gu),
      (m) => rich(m[0])[0],
    ),
  }
}
function localCalendar(zone, now) {
  const date = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
  const weekday = new Intl.DateTimeFormat('es', {
    timeZone: zone,
    weekday: 'long',
  }).format(now)
  return { date, weekday, zone }
}
export async function run(body, env, notion, model, now = new Date()) {
  const { text, request_id, reply_to } = body
  if (/^preparar mi panel[.!]?$/i.test(text.trim()) && !reply_to) {
    await initialize(notion)
    return reply('ok', 'Panel preparado. Ya puedes dictar tu primera captura.')
  }
  const sources = await notion.catalog()
  const memory = sources.find((x) => x.internal && x.name === MEMORY)
  if (!memory)
    throw new Problem('Di «preparar mi panel» para inicializar Notion.')
  const key = await memoryKey(env.ASSISTANT_TOKEN)
  const fingerprint = hex(
    await crypto.subtle.digest(
      'SHA-256',
      encoder.encode(JSON.stringify([text, reply_to])),
    ),
  )
  const lookup = async (id) =>
    (
      await notion.query(memory, {
        filter: { property: 'Nombre', title: { equals: id } },
        page_size: 2,
      })
    ).results[0]
  const existing = await lookup(request_id)
  if (existing) {
    const data = await memoryData(existing, key)
    if (!data || data.fingerprint !== fingerprint)
      throw new Problem('Este identificador ya pertenece a otra petición.')
    return (
      data.result ||
      reply(
        'error',
        'Esta petición ya se inició. Comprueba los resultados en Notion antes de repetirla.',
      )
    )
  }
  const latest = (
    await notion.query(memory, {
      sorts: [{ property: 'Momento', direction: 'descending' }],
      page_size: 1,
    })
  ).results[0]
  const prior = latest && (await memoryData(latest, key))
  const fresh = prior && now.getTime() - prior.time < lifetime
  let recent =
    fresh && prior.recent && now.getTime() - prior.recent.time < lifetime
      ? prior.recent
      : null
  let pending
  if (reply_to) {
    if (!fresh || prior.request_id !== reply_to || !prior.pending)
      throw new Problem(
        'La aclaración ha caducado. Repite la petición completa.',
      )
    pending = prior.pending
  }
  const state = { fingerprint, request_id, time: now.getTime(), recent }
  const journal = await notion.create(memory, {
    Nombre: { title: rich(request_id) },
    Momento: { number: now.getTime() },
    Datos: await dataProperty(state, key),
  })
  const save = async (result, awaiting) => {
    Object.assign(state, { recent, result, pending: awaiting })
    await notion.patch(journal.id, {
      properties: { Datos: await dataProperty(state, key) },
    })
    return result
  }
  const ask = (message, p) =>
    save(reply('clarification', message, { reply_to: request_id }), {
      ...p,
      prompt: message,
    })
  const calendar = localCalendar(env.TIMEZONE || 'Europe/Madrid', now)
  const language = env.LANGUAGE || 'es'
  const ctx = { notion, model, sources, recent, today: calendar.date, language }
  let question = pending?.question || text
  try {
    let steps
    if (pending?.steps) {
      if (!/^(sí|si|confirmo|confirmar|yes)[.! ]*$/i.test(text.trim()))
        return save(reply('cancelled', 'Operación cancelada.'))
      steps = pending.steps
    } else {
      if (pending)
        question +=
          '\nPregunta del asistente: ' +
          pending.prompt +
          '\nRespuesta del usuario: ' +
          text
      if (question.length > 4200)
        throw new Problem('Reformula la petición completa en una frase.')
      const catalog = []
      for (const s of sources.filter((x) => !x.internal)) {
        catalog.push({
          name: s.name,
          purpose: s.purpose,
          fields: describe(await notion.schema(s)),
        })
      }
      if (JSON.stringify(catalog).length > 16000)
        throw new Problem(
          'Reduce los campos u opciones de las secciones habilitadas.',
        )
      const plan = await model.plan({
        question,
        calendar,
        language,
        catalog,
        recent: recent && { section: recent.section, title: recent.title },
      })
      if (typeof plan.question === 'string' && plan.question)
        return ask(String(plan.question).slice(0, 320), { question })
      if (
        !Array.isArray(plan.actions) ||
        !plan.actions.length ||
        plan.actions.length > 5
      )
        throw new Problem('Pide entre una y cinco acciones concretas.')
      steps = []
      for (const action of plan.actions) {
        try {
          const step = await prepare(action, { ...ctx, question })
          if (step.kind === 'ask') return ask(step.message, { question })
          steps.push(step)
        } catch (e) {
          steps.push({
            kind: 'error',
            message: safeError(e),
            clarify: e instanceof Clarify,
          })
        }
      }
      const writes = steps.filter((x) =>
        ['archive', 'update', 'create'].includes(x.kind),
      )
      const distinct = new Set(
        writes.map((x) => x.id || JSON.stringify([x.section, x.name, x.props])),
      )
      if (distinct.size < writes.length)
        return ask(
          'Hay acciones repetidas sobre el mismo registro. Indica un único cambio por registro.',
          { question },
        )
      if (steps.length === 1 && steps[0].clarify)
        return ask(steps[0].message, { question })
      if (writes.length >= 3 || writes.some((x) => x.confirm)) {
        const labels = {
          archive: 'archivar',
          create: 'crear',
          update: 'actualizar',
        }
        const summary = writes
          .map((x) => labels[x.kind] + ' «' + x.name + '» en ' + x.section)
          .join(', ')
        return ask('¿Confirmas ' + summary + '? Responde sí o no.', {
          question,
          steps,
        })
      }
    }
    const results = []
    for (const step of steps) {
      try {
        if (step.kind === 'error') throw new Problem(step.message)
        const result = await apply(step, ctx, question)
        if ('recent' in result)
          recent = result.recent && { ...result.recent, time: now.getTime() }
        results.push({ ok: true, speech: result.speech })
      } catch (e) {
        results.push({ ok: false, speech: safeError(e) })
      }
    }
    const ok = results.filter((r) => r.ok).length
    const result = reply(
      ok === results.length ? 'ok' : ok ? 'partial' : 'error',
      results.map((r) => r.speech).join(' '),
      { results },
    )
    try {
      return await save(result)
    } catch {
      return {
        ...result,
        status: ok ? 'partial' : 'error',
        speech: result.speech + ' No pude guardar el contexto de la petición.',
      }
    }
  } catch (e) {
    return save(reply('error', safeError(e)))
  }
}

import { encode, Problem, readFields } from './notion.js'

export class Clarify extends Problem {}
const fail = (message) => {
  throw new Clarify(message)
}
async function revision(row) {
  const values = Object.entries(readFields(row)).sort(([a], [b]) =>
    a.localeCompare(b),
  )
  const hash = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(JSON.stringify(values)),
  )
  return (
    row.last_edited_time +
    '/' +
    Array.from(new Uint8Array(hash), (x) =>
      x.toString(16).padStart(2, '0'),
    ).join('')
  )
}
const filterable = [
  'title',
  'rich_text',
  'select',
  'status',
  'checkbox',
  'date',
  'number',
]
function conditions(schema, values = {}, negative = false) {
  return Object.entries(values).map(([property, value]) => {
    const p = schema[property]
    if (!p || !filterable.includes(p.type))
      fail('Ese filtro no está disponible.')
    if (p.type === 'date' && value && typeof value === 'object' && !negative) {
      const pairs = Object.entries(value)
      if (
        pairs.length !== 1 ||
        !['before', 'after', 'on_or_before', 'on_or_after'].includes(
          pairs[0][0],
        )
      )
        fail('Revisa el intervalo de fechas.')
      encode(p, pairs[0][1])
      return { property, date: value }
    }
    encode(p, value)
    return {
      property,
      [p.type]: { [negative ? 'does_not_equal' : 'equals']: value },
    }
  })
}
function match(filters) {
  if (!filters.length) return {}
  return { filter: filters.length === 1 ? filters[0] : { and: filters } }
}
const setKeys = ['reps', 'kg', 'sideKg', 'note']
function checkedSet(set) {
  if (
    !set ||
    !Object.keys(set).length ||
    Object.keys(set).some((k) => !setKeys.includes(k))
  )
    fail('Describe cada serie.')
  for (const [k, v] of Object.entries(set)) {
    if (
      k === 'note'
        ? typeof v !== 'string' || /[\n\r|]/.test(v) || v.length > 150
        : !Number.isFinite(v) || v < 0 || (k === 'reps' && !Number.isInteger(v))
    )
      fail('Revisa las cantidades de la serie.')
  }
  return set
}
const labels = { reps: 'rep', kg: 'kg', sideKg: 'kg/lado', note: '' }
function renderSet(set) {
  return setKeys
    .filter((k) => set[k] !== undefined)
    .map((k) => (String(set[k]) + ' ' + labels[k]).trim())
    .join(' | ')
}
function reviseSet(line, patch) {
  const values = {}
  for (const part of line.split(' | ')) {
    const m = /^(\d+(?:\.\d+)?) (rep|kg|kg\/lado)$/.exec(part)
    if (m)
      values[Object.keys(labels).find((k) => labels[k] === m[2])] = Number(m[1])
    else values.note = values.note ? values.note + ' | ' + part : part
  }
  return renderSet({ ...values, ...patch })
}
const writable = (schema, fields) =>
  Object.fromEntries(
    Object.entries(fields).map(([k, v]) => [k, encode(schema[k], v)]),
  )
export async function prepare(a, ctx) {
  const { notion, sources, recent, today } = ctx
  if (
    !a ||
    ![
      'create',
      'update',
      'complete',
      'append',
      'archive',
      'query',
      'workout',
      'lastSet',
    ].includes(a.op)
  )
    fail('Reformula la acción.')
  const s =
    sources.find((x) => x.name === a.section) ||
    (a.op === 'create' && sources.find((x) => x.name === 'Sin clasificar'))
  if (!s || s.internal) fail('La sección solicitada no está habilitada.')
  const schema = await notion.schema(s)
  const titleKey = Object.keys(schema).find((k) => schema[k].type === 'title')
  const fields =
    s.name === a.section
      ? { ...a.fields }
      : { Descripción: ctx.question || a.title }
  const workouts = ['workout', 'lastSet'].includes(a.op)
  if (workouts && s.name !== 'Entrenamientos')
    fail('Selecciona Entrenamientos para las series.')
  const title = a.title?.trim()
  if (title && title.length > 250) fail('Acorta el título.')
  const filters = [
    ...conditions(schema, a.filters),
    ...conditions(schema, a.exclude, true),
  ]
  const isCreate = a.op === 'create'
  if (isCreate && s.name === 'Tareas' && !fields.Estado)
    fields.Estado = 'Pendiente'
  if (isCreate && s.name === 'Ideas de contenido' && !fields.Estado)
    fields.Estado = 'Idea'
  if (a.op === 'complete') fields.Estado = 'Completada'
  if (isCreate && fields.Plazo)
    filters.push(...conditions(schema, { Plazo: fields.Plazo }))
  if (workouts && !a.recent)
    filters.push(
      ...conditions(schema, {
        Fecha: fields.Fecha || today,
        Sesión: fields.Sesión || 'Principal',
      }),
    )
  let rows,
    more = false
  if (a.recent) {
    if (!recent || recent.section !== s.name || isCreate)
      fail('Indica el título del registro al que te refieres.')
    rows = [await notion.record(recent.id, s)]
    const values = readFields(rows[0])
    if (
      title &&
      title.toLocaleLowerCase() !== (values[titleKey] || '').toLocaleLowerCase()
    )
      fail(
        'El título difiere del registro reciente. Indica el título concreto.',
      )
    if (Object.entries(a.filters || {}).some(([k, v]) => values[k] !== v))
      fail('Los datos indicados difieren del registro reciente.')
    if (recent.version && recent.version !== (await revision(rows[0])))
      fail('El registro reciente ha cambiado. Indica su título.')
  } else {
    if (!title && a.op !== 'query') fail('Indica el título concreto.')
    if (title)
      filters.push({
        property: titleKey,
        title: { [isCreate || workouts ? 'equals' : 'contains']: title },
      })
    const sort =
      schema.Fecha?.type === 'date'
        ? { property: 'Fecha', direction: 'descending' }
        : { timestamp: 'created_time', direction: 'descending' }
    const r = await notion.query(s, {
      ...match(filters),
      sorts: [sort],
      page_size: 8,
    })
    rows = r.results
    more = r.has_more
  }
  if (a.op === 'query') {
    const only = rows.length === 1 && !more ? rows[0] : null
    return {
      kind: 'query',
      section: s.name,
      rows: rows.map(readFields),
      more,
      recent: only && {
        section: s.name,
        id: only.id,
        title: readFields(only)[titleKey],
        version: await revision(only),
      },
    }
  }
  if (more || rows.length > 1) {
    const options = rows.slice(0, 4).map((r) => {
      const v = readFields(r)
      return [v[titleKey], v.Plazo || v.Fecha, v.Proyecto]
        .filter(Boolean)
        .join(', ')
    })
    return {
      kind: 'ask',
      message:
        'Hay varias coincidencias. Indica el título y un dato que las distinga: ' +
        options.join('; '),
    }
  }
  const row = rows[0]
  const old = row ? readFields(row) : {}
  const name = row ? old[titleKey] : title
  if (isCreate && row) {
    const changed = Object.entries(fields).some(
      ([k, v]) => JSON.stringify(old[k]) !== JSON.stringify(v),
    )
    if (changed)
      return {
        kind: 'ask',
        message:
          'Ya existe «' +
          name +
          '» con otros datos. ¿Quieres actualizarla o usar otro título?',
      }
    return {
      kind: 'duplicate',
      name,
      recent: {
        section: s.name,
        id: row.id,
        title: name,
        version: await revision(row),
      },
    }
  }
  if (!row && !isCreate && a.op !== 'workout')
    fail('No encuentro ese registro. Indica su título.')
  if (row && workouts && a.recent && old.Fecha !== today && !a.filters?.Fecha)
    fail('Indica la fecha de la sesión que quieres modificar.')
  if (workouts) {
    if (!Array.isArray(a.sets) || !a.sets.length || a.sets.length > 30)
      fail('Indica entre una y treinta series.')
    const sets = a.sets.map(checkedSet)
    const lines = old.Series?.split('\n') || []
    if (a.op === 'lastSet') {
      if (!lines.length || sets.length !== 1)
        fail('No puedo identificar la última serie.')
      lines[lines.length - 1] = reviseSet(lines.at(-1), sets[0])
    } else lines.push(...sets.map(renderSet))
    fields.Series = lines.join('\n')
    fields.Fecha = old.Fecha || fields.Fecha || today
    fields.Sesión = old.Sesión || fields.Sesión || 'Principal'
  }
  if (a.op === 'append') {
    for (const k of Object.keys(fields)) {
      if (schema[k]?.type !== 'rich_text')
        fail('Solo puedo añadir texto a ese registro.')
      fields[k] = [old[k], fields[k]].filter(Boolean).join('\n')
    }
  }
  if (!row) fields[titleKey] = title
  if (a.op !== 'archive' && !Object.keys(fields).length)
    fail('Especifica qué dato quieres cambiar.')
  return {
    kind: a.op === 'archive' ? 'archive' : row ? 'update' : 'create',
    section: s.name,
    name,
    sourceId: s.id,
    creationFilter: !row ? match(filters) : undefined,
    id: row?.id,
    version: row && (await revision(row)),
    props: writable(schema, fields),
    confirm:
      a.op === 'archive' ||
      (a.op === 'update' &&
        Object.keys(fields).some(
          (k) => old[k] && schema[k]?.type === 'rich_text',
        )) ||
      (row && title && name.toLocaleLowerCase() !== title.toLocaleLowerCase()),
  }
}

export async function apply(step, ctx, question) {
  const { notion, sources, model, language } = ctx
  if (step.kind === 'duplicate')
    return { recent: step.recent, speech: 'Ya existe «' + step.name + '».' }
  if (step.kind === 'query') {
    const rows = []
    let size = 0
    let more = step.more
    for (const fields of step.rows) {
      const result = {}
      for (const [k, v] of Object.entries(fields)) {
        const value = typeof v === 'string' ? v.slice(0, 1500) : v
        if (value !== v) more = true
        size += JSON.stringify(value).length
        if (size > 8500) {
          more = true
          break
        }
        result[k] = value
      }
      if (Object.keys(result).length) rows.push(result)
      if (size > 8500) break
    }
    return {
      recent: step.recent,
      speech: rows.length
        ? await model.answer(question, rows, more, language)
        : 'No encuentro coincidencias.',
    }
  }
  const s = sources.find((x) => !x.internal && x.name === step.section)
  if (!s || s.id !== step.sourceId) fail('La sección ya no está habilitada.')
  let row
  if (step.id) {
    const original = await notion.record(step.id, s)
    if ((await revision(original)) !== step.version)
      fail('El registro cambió. Vuelve a indicar la modificación.')
    row = await notion.patch(
      step.id,
      step.kind === 'archive' ? { in_trash: true } : { properties: step.props },
    )
  } else {
    const matches = await notion.query(s, {
      ...step.creationFilter,
      page_size: 1,
    })
    if (matches.results.length)
      fail('Ya hay un registro coincidente. Revisa «' + step.name + '».')
    row = await notion.create(s, step.props)
  }
  const verb = {
    create: 'Guardado',
    update: 'Actualizado',
    archive: 'Archivado',
  }[step.kind]
  return {
    speech: verb + ' en ' + s.name + ': ' + step.name + '.',
    recent:
      step.kind === 'archive'
        ? null
        : {
            section: s.name,
            id: row.id,
            title: step.name,
            version: await revision(row),
          },
  }
}

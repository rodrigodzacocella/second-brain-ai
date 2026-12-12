import test from 'node:test'
import assert from 'node:assert/strict'
import { run } from '../src/assistant.js'
import { sections, MEMORY, initialize } from '../src/template.js'
import { readFields, rootId, encode, Problem } from '../src/notion.js'
import { Model } from '../src/model.js'

function page(properties) {
  return Object.fromEntries(
    Object.entries(properties).map(([k, p]) => [
      k,
      { ...p, type: Object.keys(p)[0] },
    ]),
  )
}
class Workspace {
  constructor() {
    this.sources = [
      ...sections.map(([name, , , fields]) => ({
        name,
        fields: {
          Nombre: { title: {} },
          Descripción: { rich_text: {} },
          ...fields,
        },
      })),
      {
        name: MEMORY,
        internal: true,
        fields: { Nombre: { title: {} }, Datos: { rich_text: {} } },
      },
    ].map((s) => ({ ...s, id: crypto.randomUUID() }))
    this.rows = []
  }
  async catalog() {
    return this.sources
  }
  async schema(s) {
    return page(s.fields)
  }
  async query(s, { filter, page_size, sorts }) {
    const matches = (r, f) => {
      if (!f) return true
      if (f.and) return f.and.every((x) => matches(r, x))
      const [op, v] = Object.entries(
        f[Object.keys(f).find((k) => k !== 'property')],
      )[0]
      const actual = readFields(r)[f.property]
      if (op === 'contains')
        return actual?.toLowerCase().includes(v.toLowerCase())
      return op === 'equals' ? v === actual : v !== actual
    }
    const rows = this.rows.filter(
      (r) =>
        r.parent.data_source_id === s.id && !r.in_trash && matches(r, filter),
    )
    if (sorts) rows.reverse()
    return {
      results: rows.slice(0, page_size),
      has_more: rows.length > page_size,
    }
  }
  async create(s, props) {
    if (s.name === this.failure)
      throw new Problem('Notion ha devuelto un error (503).')
    const r = {
      id: crypto.randomUUID(),
      last_edited_time: crypto.randomUUID(),
      parent: { data_source_id: s.id },
      properties: page(props),
    }
    this.rows.push(r)
    return r
  }
  async patch(id, body) {
    const row = this.rows.find((r) => r.id === id)
    Object.assign(row.properties, page(body.properties || {}))
    if (body.in_trash) row.in_trash = true
    row.last_edited_time = crypto.randomUUID()
    return row
  }
  async record(id, s) {
    const row = this.rows.find(
      (r) => r.id === id && r.parent.data_source_id === s.id && !r.in_trash,
    )
    if (!row) throw new Problem('Registro inaccesible.')
    return row
  }
}
function fixture() {
  const db = new Workspace()
  const env = { ASSISTANT_TOKEN: 'local-only-test-key-long-enough-123456' }
  const model = {
    plan: async (input) => {
      model.input = input
      return { actions: model.actions }
    },
    answer: async (_, rows) => JSON.stringify(rows),
  }
  const send = async (actions, options = {}) => {
    model.actions = actions
    return run(
      {
        request_id: crypto.randomUUID(),
        text: 'instrucción de prueba',
        ...options,
      },
      env,
      db,
      model,
      new Date('2026-03-28T23:30:00Z'),
    )
  }
  const records = (name) =>
    db.rows.filter(
      (r) =>
        r.parent.data_source_id === db.sources.find((s) => s.name === name).id,
    )
  return { db, model, send, records }
}
const task = {
  op: 'create',
  section: 'Tareas',
  title: 'Llamar a Carlos',
  fields: { Plazo: '2026-03-31' },
}
test('Tarea, fecha local cerca del cambio de hora, repetición y duplicado', async () => {
  const { send, records, model } = fixture(),
    request_id = crypto.randomUUID()
  const a = await send([task], { request_id })
  assert.equal(a.status, 'ok')
  assert.equal(model.input.calendar.date, '2026-03-29')
  assert.deepEqual(await send([], { request_id }), a)
  assert.match((await send([task])).speech, /Ya existe/)
  assert.equal(records('Tareas').length, 1)
  assert.deepEqual(readFields(records('Tareas')[0]), {
    Nombre: task.title,
    Estado: 'Pendiente',
    Plazo: '2026-03-31',
  })
})
test('Sesión con seis series, corrección específica y consulta histórica', async () => {
  const { send, records } = fixture()
  const workout = {
    op: 'workout',
    section: 'Entrenamientos',
    title: 'Press de banca',
  }
  await send([
    { ...workout, sets: [12, 10, 8].map((reps) => ({ reps, kg: 60 })) },
  ])
  await send([
    {
      ...workout,
      title: undefined,
      recent: true,
      sets: [8, 6, 5].map((reps) => ({ reps, kg: 65 })),
    },
  ])
  await send([
    {
      op: 'lastSet',
      section: workout.section,
      recent: true,
      sets: [{ reps: 7 }],
    },
  ])
  const [row] = records(workout.section)
  assert.equal(records(workout.section).length, 1)
  assert.equal(
    readFields(row).Series,
    '12 rep | 60 kg\n10 rep | 60 kg\n8 rep | 60 kg\n8 rep | 65 kg\n6 rep | 65 kg\n7 rep | 65 kg',
  )
  assert.match(
    (await send([{ ...workout, op: 'query' }])).speech,
    /7 rep \| 65 kg/,
  )
})
test('Dos acciones y resultados parciales por un error de Notion', async () => {
  const { db, send, records } = fixture()
  await send([task])
  db.failure = 'Ideas generales'
  const r = await send([
    { ...task, op: 'complete', fields: {} },
    { op: 'create', section: db.failure, title: 'Aplicación de facturas' },
  ])
  assert.equal(r.status, 'partial')
  assert.equal(readFields(records('Tareas')[0]).Estado, 'Completada')
  assert.equal(r.results[1].ok, false)
})
test('Confirmación vinculada al lote, archivo y revisión de versiones', async () => {
  const { send, records, db } = fixture()
  const group = [
    task,
    { op: 'create', section: 'Notas personales', title: 'Llave' },
    { op: 'create', section: 'Ideas de contenido', title: 'Disciplina' },
  ]
  const p = await send(group)
  assert.equal(p.status, 'clarification')
  assert.equal(records('Tareas').length, 0)
  assert.equal(
    (await send([], { reply_to: p.reply_to, text: 'sí' })).status,
    'ok',
  )
  const archive = { op: 'archive', section: task.section, title: task.title }
  const a = await send([archive])
  await db.patch(records('Tareas')[0].id, { properties: {} })
  assert.equal(
    (await send([], { reply_to: a.reply_to, text: 'sí' })).status,
    'error',
  )
  const b = await send([archive])
  assert.equal(
    (await send([], { reply_to: b.reply_to, text: 'no' })).status,
    'cancelled',
  )
  const c = await send([archive])
  await send([], { reply_to: c.reply_to, text: 'confirmo' })
  assert.equal(records('Tareas')[0].in_trash, true)
})
test('Ambigüedad, filtro por fecha y referencia a la consulta', async () => {
  const { send, records } = fixture()
  await send([task])
  await send([{ ...task, fields: { Plazo: '2026-04-04' } }])
  assert.equal(
    (await send([{ op: 'complete', section: 'Tareas', title: 'Carlos' }]))
      .status,
    'clarification',
  )
  await send([
    {
      op: 'query',
      section: 'Tareas',
      filters: { Plazo: '2026-04-04' },
      exclude: { Estado: 'Completada' },
    },
  ])
  await send([{ op: 'complete', section: 'Tareas', recent: true }])
  assert.deepEqual(
    records('Tareas').map((r) => readFields(r).Estado),
    ['Pendiente', 'Completada'],
  )
})
test('Alta personalizada, anexar, aprender y conservar capturas inciertas', async () => {
  const { send, records, db } = fixture()
  db.sources.push({
    id: 'recetas',
    name: 'Recetas',
    fields: { Nombre: { title: {} }, Ingredientes: { rich_text: {} } },
  })
  await send([
    {
      op: 'create',
      section: 'Recetas',
      title: 'Pan',
      fields: { Ingredientes: 'Harina' },
    },
  ])
  await send([
    {
      op: 'append',
      section: 'Recetas',
      recent: true,
      fields: { Ingredientes: 'Agua' },
    },
  ])
  assert.equal(readFields(records('Recetas')[0]).Ingredientes, 'Harina\nAgua')
  await send([
    { op: 'create', section: 'Desconocida', title: 'Captura original' },
  ])
  assert.equal(records('Sin clasificar').length, 1)
  await send([
    {
      op: 'create',
      section: 'Aprendizajes',
      title: 'Carga mental',
      fields: {
        Fuente: 'Podcast',
        Descripción:
          'Según el podcast, las tareas pendientes dificultan concentrarse.',
      },
    },
  ])
  assert.equal(readFields(records('Aprendizajes')[0]).Fuente, 'Podcast')
  assert.equal(
    (await send([{ op: 'archive', section: MEMORY, title: 'x' }])).status,
    'clarification',
  )
})
test('Validación de URL de página, propiedades, selección y fechas', () => {
  assert.equal(
    rootId(
      'https://www.notion.so/Panel-123456781234123412341234567890ab?v=abc',
    ),
    '123456781234123412341234567890ab',
  )
  for (const [type, value] of [
    ['date', '2025-02-29'],
    ['formula', 'x'],
    ['checkbox', 1],
    ['number', Infinity],
  ]) {
    assert.throws(() => encode({ type }, value), Problem)
  }
})
test('El adaptador del modelo fuerza herramienta y descarta respuestas incompletas', async (t) => {
  const call = t.mock.method(globalThis, 'fetch', async (_, opts) => {
    const data = JSON.parse(opts.body)
    assert.equal(data.tool_choice, 'required')
    assert.equal(data.store, false)
    return Response.json({
      status: 'completed',
      output: [
        {
          type: 'function_call',
          name: 'clarify',
          arguments: '{"question":"¿Qué fecha?"}',
        },
      ],
    })
  })
  const model = new Model({})
  assert.deepEqual(await model.plan({ question: 'Cita' }), {
    question: '¿Qué fecha?',
  })
  call.mock.mockImplementation(async () =>
    Response.json({ status: 'incomplete', output: [] }),
  )
  await assert.rejects(model.plan({}), Problem)
})
test('Inicialización repetible con tablero y filtros relativos', async () => {
  const blocks = [],
    views = []
  const n = {
    root: 'test',
    children: async () => blocks,
    database: async (title) =>
      blocks.push({ type: 'child_database', child_database: { title } }),
    catalog: async () => [{ name: 'Tareas', id: 'ds', db: 'db' }],
    schema: async () => ({ Estado: { id: 's' }, Plazo: { id: 'p' } }),
    api: async (path, method, body) => {
      if (path.includes('/children')) blocks.push(...body.children)
      else if (method === 'POST') views.push(body)
      else if (path.startsWith('views/'))
        return views[Number(path.split('/')[1])]
      else return { results: views.map((v, id) => ({ id })) }
    },
  }
  await initialize(n)
  await initialize(n)
  assert.equal(blocks.length, 13)
  assert.deepEqual(
    views.map((v) => v.name),
    ['Tablero', 'Hoy', 'Próximas'],
  )
  assert.deepEqual(views[1].filter.and[1].date, { equals: 'today' })
})
test('La confirmación pierde validez si se cambia su contenido dentro de Notion', async () => {
  const { send, records } = fixture()
  await send([task])
  const p = await send([
    { op: 'archive', section: 'Tareas', title: task.title },
  ])
  const latest = records(MEMORY).at(-1)
  const envelope = JSON.parse(latest.properties.Datos.rich_text[0].text.content)
  envelope.payload = envelope.payload.replace('archivar', 'modificar')
  latest.properties.Datos.rich_text[0].text.content = JSON.stringify(envelope)
  await assert.rejects(
    send([], { text: 'sí', reply_to: p.reply_to }),
    /caducado/,
  )
  assert.equal(records('Tareas')[0].in_trash, undefined)
})
test('Una aclaración conserva pregunta, contexto y respuesta del usuario', async () => {
  const { send, model } = fixture()
  await send([task])
  await send([{ ...task, fields: { Plazo: '2026-04-04' } }])
  const pending = await send(
    [{ op: 'complete', section: 'Tareas', title: 'Carlos' }],
    { text: 'Completa llamar a Carlos' },
  )
  const result = await send(
    [
      {
        op: 'complete',
        section: 'Tareas',
        title: task.title,
        filters: { Plazo: '2026-04-04' },
      },
    ],
    { text: 'La del 4 de abril', reply_to: pending.reply_to },
  )
  assert.equal(result.status, 'ok')
  assert.match(model.input.question, /varias coincidencias/)
  assert.match(model.input.question, /La del 4 de abril/)
})
test('Peso por lado y cantidad de series sin inventar repeticiones', async () => {
  const { send, records } = fixture()
  await send([
    {
      op: 'workout',
      section: 'Entrenamientos',
      title: 'Bíceps',
      sets: Array.from({ length: 3 }, () => ({ sideKg: 15 })),
    },
  ])
  assert.equal(
    readFields(records('Entrenamientos')[0]).Series,
    '15 kg/lado\n15 kg/lado\n15 kg/lado',
  )
})
test('Un corte al guardar el diario conserva la respuesta de las escrituras verificadas', async () => {
  const { db, send, records } = fixture()
  db.patch = async () => {
    throw new Error('red')
  }
  const r = await send([task])
  assert.equal(r.status, 'partial')
  assert.equal(r.results[0].ok, true)
  assert.equal(records('Tareas').length, 1)
})

test('La consulta de pendientes incluye en progreso y se resuelve sin pedir confirmación', async () => {
  const model = new Model({})
  const plan = await model.plan({
    question: '¿Qué tareas tengo pendientes?',
    catalog: [{ name: 'Tareas', fields: { Estado: ['Pendiente', 'En progreso', 'Completada'] } }],
  })
  assert.deepEqual(plan.actions, [{ op: 'query', section: 'Tareas', exclude: { Estado: 'Completada' } }])
})

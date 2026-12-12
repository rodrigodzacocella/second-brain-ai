export const PREFIX = 'IA · '
export const MEMORY = 'Memoria del asistente'
export const rich = (content) =>
  content ? [{ type: 'text', text: { content } }] : []
const select = (...names) => ({
  select: { options: names.map((name) => ({ name })) },
})
const text = { rich_text: {} }
const date = { date: {} }
const common = {
  Nombre: { title: {} },
  Descripción: text,
  Creación: { created_time: {} },
}

export const sections = [
  [
    'Tareas',
    '☑️',
    'Acciones con un resultado pendiente.',
    {
      Estado: select('Pendiente', 'En progreso', 'Completada'),
      Plazo: date,
      Prioridad: select('Alta', 'Media', 'Baja'),
      Proyecto: text,
    },
  ],
  [
    'Ideas de contenido',
    '🎬',
    'Piezas para publicar.',
    {
      Gancho: text,
      Formato: text,
      Plataforma: text,
      Temática: text,
      Estado: select('Idea', 'En desarrollo', 'Publicada'),
    },
  ],
  [
    'Ideas generales',
    '💡',
    'Negocios, proyectos, propuestas y mejoras.',
    {
      Categoría: select(
        'Negocio',
        'Proyecto',
        'Propuesta',
        'Reflexión',
        'Mejora',
      ),
    },
  ],
  [
    'Entrenamientos',
    '🏋️',
    'Un ejercicio por sesión. Series en orden, una por línea.',
    {
      Fecha: date,
      Sesión: text,
      Series: text,
      Observaciones: text,
    },
  ],
  [
    'Aprendizajes',
    '📖',
    'Conocimientos y reflexiones atribuidos a la fuente.',
    {
      Fuente: text,
      Ejemplos: text,
      Aplicaciones: text,
    },
  ],
  [
    'Notas personales',
    '📝',
    'Datos y recordatorios informativos personales.',
    {},
  ],
  ['Sin clasificar', '📥', 'Capturas cuyo destino es incierto.', {}],
]

export async function initialize(notion) {
  const children = await notion.children()
  const names = new Set(
    children
      .filter((b) => b.type === 'child_database')
      .map((b) => b.child_database.title),
  )
  if (!children.some((b) => b.type === 'callout')) {
    await notion.api('blocks/' + notion.root + '/children', 'PATCH', {
      children: [
        {
          object: 'block',
          type: 'callout',
          callout: {
            icon: { type: 'emoji', emoji: '🌿' },
            rich_text: rich(
              'Mi segundo cerebro  ·  Captura por voz. Revisa tus tareas y recupera lo aprendido.',
            ),
          },
        },
      ],
    })
  }
  const headings = new Set(
    children
      .filter((b) => b.type === 'heading_2')
      .map((b) =>
        b.heading_2.rich_text
          .map((t) => t.plain_text ?? t.text?.content)
          .join(''),
      ),
  )
  async function heading(label) {
    if (!label || headings.has(label)) return
    await notion.api('blocks/' + notion.root + '/children', 'PATCH', {
      children: [
        {
          object: 'block',
          type: 'heading_2',
          heading_2: { rich_text: rich(label) },
        },
      ],
    })
    headings.add(label)
  }
  const groups = {
    Tareas: 'Agenda',
    'Ideas de contenido': 'Ideas',
    Entrenamientos: 'Mi diario',
  }
  for (const [name, emoji, description, fields] of sections) {
    if (!names.has(PREFIX + name)) await heading(groups[name])
    if (!names.has(PREFIX + name))
      await notion.database(PREFIX + name, emoji, description, {
        ...common,
        ...fields,
      })
  }
  if (!names.has(MEMORY)) await heading('Configuración')
  if (!names.has(MEMORY))
    await notion.database(
      MEMORY,
      '🔒',
      'Control de peticiones. Mantén esta sección privada.',
      {
        Nombre: { title: {} },
        Datos: text,
        Momento: { number: {} },
        Creación: { created_time: {} },
      },
    )
  const tasks = (await notion.catalog()).find((s) => s.name === 'Tareas')
  const schema = await notion.schema(tasks)
  const status = schema.Estado.id
  const deadline = schema.Plazo.id
  const pending = { property: status, select: { does_not_equal: 'Completada' } }
  const views = await notion.api('views?database_id=' + tasks.db)
  if (views.has_more || views.results.length > 16)
    throw new Error('Demasiadas vistas para inicializar.')
  const namesOfViews = new Set()
  for (const ref of views.results) {
    const view = await notion.api('views/' + ref.id)
    namesOfViews.add(view.name)
  }
  const definitions = [
    {
      name: 'Tablero',
      type: 'board',
      configuration: {
        type: 'board',
        group_by: {
          type: 'select',
          property_id: status,
          sort: { type: 'manual' },
          hide_empty_groups: false,
        },
      },
    },
    ...[
      ['Hoy', { equals: 'today' }],
      ['Próximas', { after: 'today' }],
    ].map(([name, date]) => ({
      name,
      type: 'table',
      filter: { and: [pending, { property: deadline, date }] },
      sorts: [{ property: deadline, direction: 'ascending' }],
    })),
  ]
  for (const view of definitions) {
    if (!namesOfViews.has(view.name)) {
      await notion.api('views', 'POST', {
        database_id: tasks.db,
        data_source_id: tasks.id,
        ...view,
      })
    }
  }
}

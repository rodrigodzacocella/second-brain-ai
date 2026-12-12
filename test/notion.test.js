import test from 'node:test'
import assert from 'node:assert/strict'
import { Notion } from '../src/notion.js'
import { rich } from '../src/template.js'

const root = '19d388b0-99e1-480c-b3bf-04f83aca0d15'
test('Descubre únicamente bases propias de fuente única y prefijo autorizado', async (t) => {
  const calls = []
  const block = (id, title) => ({
    type: 'child_database',
    id,
    child_database: { title },
  })
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    assert.equal(request.headers['Notion-Version'], '2026-03-11')
    const path = new URL(url).pathname.replace('/v1/', '')
    calls.push(path)
    if (path === 'search')
      return Response.json({
        results: [
          {
            id: root,
            properties: {
              title: { type: 'title', title: rich('Segundo cerebro') },
            },
          },
        ],
      })
    if (path.startsWith('blocks/'))
      return Response.json({
        results: [
          block('allowed', 'IA · Viajes'),
          block('off', 'Privada'),
          block('linked', 'IA · Externa'),
        ],
      })
    if (path.startsWith('databases/'))
      return Response.json({
        data_sources: [{ id: 'viajes' }],
        parent: { page_id: path.endsWith('allowed') ? root : 'otra' },
        description: rich('Itinerarios'),
      })
    throw Error('Ruta inesperada')
  })
  const n = await new Notion({ NOTION_TOKEN: 'solo-pruebas' }).locate()
  assert.deepEqual(
    (await n.catalog()).map((s) => s.name),
    ['Viajes'],
  )
  assert.ok(!calls.includes('databases/off'))
})
test('Exige desambiguar dos páginas raíz antes de acceder a sus secciones', async (t) => {
  const row = {
    id: root,
    properties: { title: { type: 'title', title: rich('Segundo cerebro') } },
  }
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({ results: [row, row] }),
  )
  await assert.rejects(new Notion({}).locate(), /única página/)
})

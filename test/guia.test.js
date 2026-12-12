import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const read = (path) => readFile(new URL('../' + path, import.meta.url))
test('La descarga móvil coincide con el atajo firmado de la distribución', async () => {
  assert.deepEqual(
    await read('docs/guia/Jarvis.shortcut'),
    await read('atajo/Jarvis.shortcut'),
  )
})
test('El instalador autoaloja sus recursos y solo enlaza a proveedores para introducir claves', async () => {
  const page = String(await read('docs/index.html'))
  assert.doesNotMatch(page, /<(form|input|textarea|iframe)\b/i)
  assert.match(page, /connect-src 'none'/)
  for (const [, path] of page.matchAll(/(?:src|href)="(guia\/[^"]+)"/g)) {
    assert.ok((await read('docs/' + path)).length > 0, path)
  }
  for (const name of String(await read('.dev.vars.example')).matchAll(
    /^(\w+)=/gm,
  )) {
    assert.ok(page.includes(name[1]), name[1])
  }
})

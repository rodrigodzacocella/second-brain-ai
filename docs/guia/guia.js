;(() => {
  'use strict'
  const byId = (id) => document.getElementById(id)
  const steps = Array.from(document.querySelectorAll('.step'))
  const storageKey = 'second-brain.guia.v1'
  const config = window.distribucion || {}

  function officialURL(value, hosts) {
    try {
      const url = new URL(value)
      if (
        url.protocol === 'https:' &&
        !url.username &&
        !url.password &&
        !url.port &&
        !url.hash &&
        !url.search &&
        hosts.some((host) =>
          host.startsWith('.')
            ? url.hostname.endsWith(host)
            : url.hostname === host,
        )
      )
        return url
    } catch {
      /* En la edición local algunos enlaces todavía no existen. */
    }
    return null
  }

  function publishLink(id, url) {
    if (!url) return
    const a = byId(id)
    a.href = url.href
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    a.hidden = false
  }

  const pages = /^([a-z0-9-]+)\.github\.io$/i.exec(location.hostname)
  const project = location.pathname.split('/')[1]
  const inferred =
    pages &&
    /^[a-z0-9_.-]+$/i.test(project) &&
    project !== '.' &&
    project !== '..'
      ? 'https://github.com/' + pages[1] + '/' + project
      : ''
  const repo = officialURL(config.repositorio || inferred, [
    'github.com',
    'gitlab.com',
  ])
  if (repo && repo.pathname.split('/').filter(Boolean).length >= 2) {
    const deploy = new URL('https://deploy.workers.cloudflare.com/')
    deploy.searchParams.set('url', repo.href)
    publishLink('deploy', deploy)
    byId('release-note').hidden = true
  }
  publishLink(
    'template',
    officialURL(config.plantillaNotion, [
      'app.notion.com', 'notion.so',
      'www.notion.so',
      '.notion.site',
      'notion.site',
    ]),
  )
  const icloud = officialURL(config.atajoICloud, [
    'www.icloud.com',
    'icloud.com',
  ])
  if (icloud && /^\/shortcuts\/[a-f0-9]{32}\/?$/i.test(icloud.pathname)) {
    const shortcut = byId('shortcut')
    shortcut.removeAttribute('download')
    shortcut.textContent = 'Instalar Jarvis desde iCloud ↗'
    publishLink('shortcut', icloud)
  }

  byId('instagram').hidden = !/Instagram/i.test(navigator.userAgent)

  let done = 0
  try {
    const saved = Number(localStorage.getItem(storageKey))
    if (Number.isInteger(saved) && saved >= 0 && saved < 16) done = saved
  } catch {
    /* Safari puede restringir el almacenamiento. El recorrido sigue en memoria. */
  }
  function save() {
    try {
      if (done) localStorage.setItem(storageKey, String(done))
      else localStorage.removeItem(storageKey)
    } catch {
      /* Pestaña sin almacenamiento persistente. */
    }
  }
  function next() {
    return steps.find((_, index) => !(done & (1 << index)))
  }
  function render() {
    let count = 0
    steps.forEach((step, index) => {
      const complete = Boolean(done & (1 << index))
      if (complete) count++
      step.classList.toggle('complete', complete)
      step.querySelector('.num').textContent = complete
        ? '✓'
        : String(index + 1).padStart(2, '0')
      step
        .querySelector('.num')
        .setAttribute(
          'aria-label',
          complete ? 'Paso completado' : 'Paso ' + (index + 1),
        )
      step.querySelector('.done').hidden = complete
    })
    byId('count').textContent = count + ' de 4 pasos hechos'
    byId('progress').value = count
    byId('finished').hidden = count !== 4
    byId('reset').hidden = !done
    byId('start').href = count
      ? '#' + (next()?.id || 'finished')
      : '#instalacion'
    byId('start').firstChild.textContent =
      count === 0
        ? 'Empezar instalación '
        : count === 4
          ? 'Ver mi instalación '
          : 'Continuar instalación '
  }
  function openStep(step, focus) {
    steps.forEach((other) => {
      other.open = other === step
    })
    if (focus) {
      step.querySelector('summary').focus({ preventScroll: true })
      step.scrollIntoView({ block: 'start' })
    }
  }
  steps.forEach((step, index) => {
    step.addEventListener('toggle', () => {
      if (step.open)
        steps.forEach((other) => {
          if (other !== step) other.open = false
        })
    })
    step.querySelector('.done').addEventListener('click', () => {
      done |= 1 << index
      save()
      render()
      const target = next()
      if (target) {
        history.replaceState(null, '', '#' + target.id)
        openStep(target, true)
      } else {
        history.replaceState(null, '', '#finished')
        byId('finished').tabIndex = -1
        byId('finished').focus()
      }
    })
  })
  function followHash() {
    const step = steps.find((item) => '#' + item.id === location.hash)
    if (step) openStep(step, true)
  }
  byId('start').addEventListener('click', () => {
    if (next()) openStep(next(), false)
  })
  window.addEventListener('hashchange', followHash)
  byId('reset').addEventListener('click', () => {
    done = 0
    save()
    render()
    openStep(steps[0], false)
    byId('reset-note').textContent = 'Progreso borrado en este navegador.'
  })
  byId('progress').parentElement.hidden = false
  render()
  if (steps.some((step) => '#' + step.id === location.hash)) followHash()
  else if (next()) openStep(next(), false)

  function copyOnTap(button, status, makeText, success, fallback) {
    const link = byId(button)
    if (!window.isSecureContext || !navigator.clipboard?.writeText) return
    link.hidden = false
    link.addEventListener('click', async () => {
      try {
        // Safari exige iniciar la escritura dentro del gesto del usuario.
        await navigator.clipboard.writeText(makeText())
        byId(status).textContent = success
      } catch {
        byId(status).textContent = fallback
      }
    })
  }
  copyOnTap(
    'generate',
    'token-note',
    () => {
      const bytes = crypto.getRandomValues(new Uint8Array(24))
      return Array.from(bytes, (byte) =>
        byte.toString(16).padStart(2, '0'),
      ).join('')
    },
    'Token copiado. Pégalo ahora en tu gestor como ASSISTANT_TOKEN y conserva ese mismo valor para Siri.',
    'Safari no pudo copiarlo. Usa el generador de tu gestor de contraseñas y guarda 40 caracteres aleatorios.',
  )
  copyOnTap(
    'copy-prompt',
    'prompt-note',
    () => byId('prompt').textContent,
    'Instrucciones copiadas. Pégalas al abrir Work.',
    'Mantén pulsado el texto y selecciona Copiar.',
  )
})()

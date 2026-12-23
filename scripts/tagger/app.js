const app = {
  files: [],
  tags: [],
  selected: null,
  tab: 'gallery',
  filter: 'all',
  search: '',
  r2Configured: false,
  git: { hasChanges: false, files: [], branch: null },
  publishing: false,
}

try {
  const savedTab = localStorage.getItem('tagger-tab')
  if (savedTab === 'fanart' || savedTab === 'gallery') app.tab = savedTab
} catch {
  // Ignore unavailable storage and default to Galería.
}

const saveTimers = new Map()
const saveChains = new Map()
let bannerTimer = null

function $(selector) {
  return document.querySelector(selector)
}

function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function defaultTitle(file) {
  const name = file.split('/').pop() || file
  const dot = name.lastIndexOf('.')
  return dot > 0 ? name.slice(0, dot) : name
}

function displayTitle(file) {
  return file.title || defaultTitle(file.file)
}

function tagLabel(id) {
  return app.tags.find((tag) => tag.id === id)?.label || id
}

function sortTags(tags) {
  const order = new Map(app.tags.map((tag, index) => [tag.id, index]))
  return [...tags].sort((a, b) => {
    const ai = order.has(a) ? order.get(a) : Number.MAX_SAFE_INTEGER
    const bi = order.has(b) ? order.get(b) : Number.MAX_SAFE_INTEGER
    return ai - bi || a.localeCompare(b)
  })
}

function selectedFile() {
  return app.files.find((file) => file.file === app.selected) || null
}

function fileKind(file) {
  return file.kind === 'fanart' ? 'fanart' : 'gallery'
}

function tabFiles(tab = app.tab) {
  return [...app.files]
    .filter((file) => fileKind(file) === tab)
    .sort(
      (a, b) =>
        String(b.date || '').localeCompare(String(a.date || '')) ||
        displayTitle(a).localeCompare(displayTitle(b)) ||
        a.file.localeCompare(b.file),
    )
}

function normalizeSourceUrl(value) {
  const trimmed = String(value ?? '').trim()
  if (!trimmed) return ''
  let candidate = trimmed
  if (!/^[a-z][a-z0-9+.-]*:/i.test(candidate)) candidate = `https://${candidate}`
  try {
    const url = new URL(candidate)
    if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString()
  } catch {
    // Let the server report invalid URLs.
  }
  return trimmed
}

function extensionForMime(type) {
  if (/jpe?g/i.test(type)) return '.jpg'
  if (/webp/i.test(type)) return '.webp'
  if (/avif/i.test(type)) return '.avif'
  if (/tiff?/i.test(type)) return '.tiff'
  return '.png'
}

function previewUrl(file, width) {
  return `/api/preview?file=${encodeURIComponent(file)}&w=${width}`
}

async function api(path, options) {
  const res = await fetch(path, options)
  let data = null
  try {
    data = await res.json()
  } catch {
    data = null
  }
  if (!res.ok) throw new Error(data?.error || `Error ${res.status}`)
  return data
}

function showBanner(message, type = 'info', timeout = 4500) {
  const banner = $('#banner')
  banner.textContent = message
  banner.className = `banner ${type}`
  clearTimeout(bannerTimer)
  if (timeout > 0) {
    bannerTimer = setTimeout(() => banner.classList.add('hidden'), timeout)
  }
}

function showError(message) {
  showBanner(message, 'error', 6000)
}

function setSaveStatus(text) {
  const el = $('#saveStatus')
  if (el) el.textContent = text
}

async function loadState({ keepSelection = true } = {}) {
  const data = await api('/api/state')
  app.files = data.files
  app.tags = data.tags
  app.r2Configured = data.r2Configured
  const filesInTab = tabFiles(app.tab)
  if (!keepSelection || !filesInTab.some((file) => file.file === app.selected)) {
    app.selected = filesInTab[0]?.file ?? null
  }
  render()
  if (!app.r2Configured) {
    showBanner('No se encontraron credenciales de R2 en .env: podés etiquetar y guardar, pero la subida va a fallar hasta configurarlas.', 'warn', 0)
  }
  refreshGitStatus().catch(() => {})
}

async function refreshGitStatus() {
  try {
    const data = await api('/api/git-status')
    app.git = data
  } catch {
    app.git = { hasChanges: false, files: [], branch: null }
  }
  updatePublishButton()
}

function updatePublishButton() {
  const button = $('#publishBtn')
  if (!button) return
  const ready = Boolean(app.git?.hasChanges) && !app.publishing
  button.disabled = !ready
  button.classList.toggle('ready', ready)
  if (app.publishing) {
    button.textContent = 'Publicando…'
    button.title = 'Subiendo los cambios a GitHub…'
  } else if (app.git?.hasChanges) {
    const count = app.git.files?.length ?? 0
    button.textContent = 'Publicar cambios'
    button.title = `Commit + push a main (${count} archivo${count === 1 ? '' : 's'})`
  } else {
    button.textContent = 'Publicar cambios'
    button.title = 'No hay cambios pendientes para publicar'
  }
}

async function saveArtwork(fileName, showStatus = true) {
  const file = app.files.find((item) => item.file === fileName)
  if (!file) return Promise.resolve()
  const payload = JSON.stringify({
    file: file.file,
    kind: file.kind === 'fanart' ? 'fanart' : 'gallery',
    title: file.title,
    tags: [...file.tags],
    username: file.username,
    sourceUrl: file.sourceUrl,
    date: file.date,
  })
  const previous = saveChains.get(fileName) || Promise.resolve()
  const next = previous
    .catch(() => {})
    .then(async () => {
      try {
        await api('/api/artwork', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: payload,
        })
        if (showStatus && app.selected === fileName) setSaveStatus('Guardado ✓')
      } catch (err) {
        if (showStatus && app.selected === fileName) setSaveStatus('Error al guardar')
        showError(`No se pudo guardar ${fileName}: ${err.message}`)
        throw err
      }
    })
  saveChains.set(fileName, next)
  return next.catch(() => {})
}

function queueSave(fileName, delay = 350) {
  setSaveStatus('Guardando…')
  clearTimeout(saveTimers.get(fileName))
  saveTimers.set(fileName, setTimeout(() => {
    saveTimers.delete(fileName)
    saveArtwork(fileName)
  }, delay))
}

async function flushSaves() {
  const pending = Array.from(saveTimers.entries())
  for (const [fileName, timer] of pending) {
    clearTimeout(timer)
    saveTimers.delete(fileName)
    await saveArtwork(fileName)
  }
  await Promise.allSettled(Array.from(saveChains.values()))
}

function renderStats() {
  const untagged = app.files.filter((file) => file.tags.length === 0).length
  const total = app.files.length
  const label = total === 1 ? 'obra' : 'obras'
  $('#stats').textContent = `${total} ${label} · ${untagged} sin tags`
}

function renderTabs() {
  const counts = { gallery: 0, fanart: 0 }
  for (const file of app.files) counts[fileKind(file)]++
  document.querySelectorAll('.tab').forEach((button) => {
    const tab = button.dataset.tab
    const active = tab === app.tab
    const baseLabel = tab === 'fanart' ? 'Fanarts' : 'Galería'
    button.textContent = `${baseLabel} (${counts[tab] ?? 0})`
    button.classList.toggle('active', active)
    button.setAttribute('aria-selected', String(active))
  })
}

function renderList() {
  const list = $('#artList')
  const query = app.search.trim().toLowerCase()
  const filesInTab = tabFiles()
  let files = filesInTab
  if (app.filter === 'untagged') files = files.filter((file) => file.tags.length === 0)
  if (query) {
    files = files.filter((file) => {
      const haystack = `${file.file} ${displayTitle(file)} ${file.username || ''} ${file.tags.map(tagLabel).join(' ')}`.toLowerCase()
      return haystack.includes(query)
    })
  }

  if (files.length === 0) {
    let emptyText = 'No hay obras que coincidan con la búsqueda.'
    if (filesInTab.length === 0) {
      emptyText = app.tab === 'fanart'
        ? 'Todavía no hay fanarts. Copiá una imagen de la publicación y pegala con Ctrl+V.'
        : 'Todavía no hay obras en Galería. Agregá imágenes para empezar.'
    } else if (app.filter === 'untagged') {
      emptyText = 'No hay obras sin tags.'
    }
    list.innerHTML = `<p class="art-list-empty">${emptyText}</p>`
    return
  }

  list.innerHTML = files
    .map((file) => {
      const tagsHtml = file.tags.length
        ? file.tags.map((tag) => `<span class="mini-tag">${esc(tagLabel(tag))}</span>`).join('')
        : '<span class="mini-tag empty">sin tags</span>'
      const selected = file.file === app.selected ? ' selected' : ''
      return `
        <button type="button" class="art-item${selected}" data-file="${esc(file.file)}">
          <img class="art-thumb" src="${previewUrl(file.file, 200)}" alt="" loading="lazy" />
          <span class="art-item-info">
            <span class="art-name">${esc(displayTitle(file))}</span>
            <span class="art-file">${esc(file.date || '')} · ${esc(file.file)}</span>
            <span class="mini-tags">${tagsHtml}</span>
          </span>
        </button>
      `
    })
    .join('')
}

function renderDetail() {
  const detail = $('#detail')
  const file = selectedFile()

  if (!file) {
    detail.innerHTML = app.tab === 'fanart'
      ? `
        <div class="empty-state">
          <h2>Pegá el fanart acá</h2>
          <p>
            En la publicación hacé <strong>clic derecho → Copiar imagen</strong>, volvé a esta ventana
            y pegala con <strong>Ctrl+V</strong> (o tocá <strong>Pegar imagen</strong>).
          </p>
          <p>
            Después completá el <strong>autor/a</strong> y el <strong>link de la publicación original</strong>:
            en el sitio el nombre del autor va a linkear a ese post.
          </p>
          <p>Los fanarts se suben a R2 <strong>sin marca de agua</strong>. Formatos: PNG, JPG, WebP, AVIF y TIFF.</p>
          <div class="empty-actions">
            <button type="button" class="btn primary" id="emptyPasteBtn">Pegar imagen</button>
            <button type="button" class="btn" id="emptyAddBtn">+ Agregar archivos</button>
          </div>
        </div>
      `
      : `
        <div class="empty-state">
          <h2>Arrastrá tus imágenes acá</h2>
          <p>
            Soltá los archivos en cualquier parte de esta ventana o hacé clic en
            <strong>+ Agregar archivos</strong>. Se copian a <code>artworks-src/</code> y
            quedan listos para etiquetar.
          </p>
          <p>Formatos: PNG, JPG, WebP, AVIF y TIFF.</p>
          <button type="button" class="btn primary" id="emptyAddBtn">+ Agregar archivos</button>
        </div>
      `
    return
  }

  const isFanart = fileKind(file) === 'fanart'
  const chips = app.tags
    .map((tag) => {
      const on = file.tags.includes(tag.id) ? ' on' : ''
      const suffix = tag.id === 'nsfw' ? ' <em>(oculto)</em>' : ''
      return `<button type="button" class="chip${on}" data-tag="${esc(tag.id)}">${esc(tag.label)}${suffix}</button>`
    })
    .join('')

  detail.innerHTML = `
    <div class="detail-head">
      <div>
        <h2>${esc(displayTitle(file))}</h2>
        <p class="file-path">artworks-src/${esc(file.file)}${isFanart ? ' · Fanart' : ''}</p>
      </div>
      <span id="saveStatus" class="save-status"></span>
    </div>
    <div class="detail-body">
      <div class="preview-wrap">
        <img class="preview" src="${previewUrl(file.file, 1200)}" alt="${esc(displayTitle(file))}" />
      </div>
      <div class="fields">
        <label class="field">
          <span>Título</span>
          <input id="titleInput" class="input" type="text" value="${esc(file.title)}" placeholder="${esc(defaultTitle(file.file))}" autocomplete="off" />
        </label>

        <label class="field">
          <span>Fecha <em>(ordena la galería: más nueva primero)</em></span>
          <input id="dateInput" class="input" type="date" value="${esc(file.date || '')}" />
        </label>
        <p class="hint">${
          isFanart
            ? 'Los fanarts se suben a R2 <strong>sin marca de agua</strong>. El crédito y el link se muestran en la sección Fanarts.'
            : 'Las versiones que se suben a R2 llevan la marca de agua <strong>DEVAMON</strong> horneada en el WebP (los originales quedan intactos).'
        }</p>

        ${
          isFanart
            ? `
        <label class="field">
          <span>Autor/a</span>
          <input id="usernameInput" class="input" type="text" value="${esc(file.username)}" placeholder="@usuario" autocomplete="off" />
        </label>

        <label class="field">
          <span>Link de la publicación original <em>(opcional)</em></span>
          <input id="sourceUrlInput" class="input" type="url" value="${esc(file.sourceUrl)}" placeholder="https://..." autocomplete="off" />
        </label>
        <p class="hint">En Fanarts, el nombre del autor va a linkear a esta publicación. Si lo dejás vacío, se muestra solo el nombre.</p>
        `
            : ''
        }

        <div class="field">
          <span>Tags</span>
          <div class="chips" id="tagChips">${chips}</div>
          <p class="hint">Las obras con tag <strong>NSFW</strong> se guardan en R2 pero no se muestran en la galería pública.</p>
          <div class="new-tag-row">
            <input id="newTagInput" class="input" type="text" placeholder="Nuevo tag, ej: Renamon" maxlength="40" autocomplete="off" />
            <button type="button" class="btn" id="addTagBtn">Agregar tag</button>
          </div>
          <p class="hint">El tag nuevo queda guardado para las próximas obras y aparece solo como filtro en la galería.</p>
        </div>
      </div>
    </div>
  `

  bindDetailEvents(file)
}

function bindDetailEvents(file) {
  const titleInput = $('#titleInput')
  const dateInput = $('#dateInput')
  const usernameInput = $('#usernameInput')
  const sourceUrlInput = $('#sourceUrlInput')
  const tagChips = $('#tagChips')
  const newTagInput = $('#newTagInput')
  const addTagBtn = $('#addTagBtn')

  titleInput?.addEventListener('input', () => {
    file.title = titleInput.value
    queueSave(file.file)
  })
  titleInput?.addEventListener('blur', () => {
    renderList()
  })

  dateInput?.addEventListener('change', () => {
    file.date = dateInput.value
    renderList()
    queueSave(file.file)
  })

  usernameInput?.addEventListener('input', () => {
    file.username = usernameInput.value
    queueSave(file.file)
  })
  usernameInput?.addEventListener('blur', () => {
    renderList()
  })

  sourceUrlInput?.addEventListener('input', () => {
    file.sourceUrl = sourceUrlInput.value
  })
  sourceUrlInput?.addEventListener('change', () => {
    file.sourceUrl = normalizeSourceUrl(sourceUrlInput.value)
    sourceUrlInput.value = file.sourceUrl
    queueSave(file.file, 0)
  })

  tagChips?.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-tag]')
    if (!button) return
    toggleTag(file, button.dataset.tag)
  })

  const addNewTag = async () => {
    const label = newTagInput?.value.trim()
    if (!label) return
    if (addTagBtn) addTagBtn.disabled = true
    try {
      const res = await api('/api/tags', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ label }),
      })
      app.tags = res.tags
      if (!file.tags.includes(res.tag.id)) file.tags.push(res.tag.id)
      file.tags = sortTags(file.tags)
      await saveArtwork(file.file)
      renderList()
      renderDetail()
      setSaveStatus(res.existed ? 'Ese tag ya existía ✓' : 'Tag agregado ✓')
      refreshGitStatus().catch(() => {})
      requestAnimationFrame(() => $('#newTagInput')?.focus())
    } catch (err) {
      showError(`No se pudo agregar el tag: ${err.message}`)
      if (addTagBtn) addTagBtn.disabled = false
    }
  }

  addTagBtn?.addEventListener('click', addNewTag)
  newTagInput?.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      addNewTag()
    }
  })
}

async function toggleTag(file, tagId) {
  const index = file.tags.indexOf(tagId)
  if (index >= 0) file.tags.splice(index, 1)
  else file.tags.push(tagId)
  file.tags = sortTags(file.tags)
  document.querySelectorAll('#tagChips .chip').forEach((button) => {
    button.classList.toggle('on', file.tags.includes(button.dataset.tag))
  })
  renderList()
  setSaveStatus('Guardando…')
  await saveArtwork(file.file)
}

function render() {
  renderTabs()
  renderStats()
  renderList()
  renderDetail()
  const uploadBtn = $('#uploadBtn')
  if (uploadBtn) {
    uploadBtn.title = app.r2Configured ? '' : 'Faltan credenciales de R2 en .env'
  }
  updatePublishButton()
}

function selectFile(fileName) {
  if (app.selected === fileName) return
  app.selected = fileName
  renderList()
  renderDetail()
}

function selectTab(tab) {
  app.tab = tab === 'fanart' ? 'fanart' : 'gallery'
  try {
    localStorage.setItem('tagger-tab', app.tab)
  } catch {
    // Ignore unavailable storage.
  }
  const files = tabFiles(app.tab)
  if (!files.some((file) => file.file === app.selected)) {
    app.selected = files[0]?.file ?? null
  }
  render()
}

function isImageFile(file) {
  return (
    /\.(png|jpe?g|webp|avif|tiff)$/i.test(file.name || '') ||
    /^image\/(png|jpe?g|webp|avif|tiff)/i.test(file.type || '')
  )
}

async function importFiles(fileList, { kind = app.tab, fromClipboard = false } = {}) {
  const images = Array.from(fileList).filter(isImageFile)
  if (images.length === 0) {
    showError('No hay imágenes compatibles. Usá PNG, JPG, WebP, AVIF o TIFF.')
    return
  }
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14)
  let imported = 0
  let lastFile = null
  try {
    for (const [index, file] of images.entries()) {
      const name = fromClipboard
        ? `clipboard-${stamp}${images.length > 1 ? `-${index + 1}` : ''}${extensionForMime(file.type)}`
        : file.name
      showBanner(`Importando ${name}… (${index + 1}/${images.length})`, 'info', 0)
      const buffer = await file.arrayBuffer()
      const res = await api(
        `/api/import?name=${encodeURIComponent(name)}&mtime=${file.lastModified || 0}&kind=${encodeURIComponent(kind)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/octet-stream' },
          body: buffer,
        },
      )
      lastFile = res.file
      imported++
    }
    await loadState({ keepSelection: false })
    if (lastFile) {
      app.selected = lastFile
      render()
    }
    if (kind === 'fanart') {
      showBanner(
        imported === 1
          ? 'Fanart pegado ✓ Completá autor/a y link de la publicación original.'
          : `Se importaron ${imported} fanarts ✓ Completá autor/a y link de cada uno.`,
        'success',
        6000,
      )
    } else {
      showBanner(`Se importaron ${imported} imagen(es) a artworks-src/.`, 'success', 4500)
    }
  } catch (err) {
    showError(`No se pudo importar: ${err.message}`)
    await loadState({ keepSelection: true }).catch(() => {})
  }
}

async function uploadToR2() {
  if (!app.r2Configured) {
    showError('Faltan credenciales de R2 en el archivo .env.')
    return
  }
  if (app.files.length === 0) {
    showError('No hay obras en artworks-src/ para subir.')
    return
  }

  const uploadBtn = $('#uploadBtn')
  uploadBtn.disabled = true
  uploadBtn.textContent = 'Subiendo…'

  const panel = $('#logPanel')
  const logTitle = $('#logTitle')
  const logOutput = $('#logOutput')
  panel.classList.remove('hidden')
  logOutput.textContent = 'Guardando cambios pendientes…'
  logTitle.textContent = 'Subiendo a R2…'

  const started = Date.now()
  const timer = setInterval(() => {
    const seconds = Math.round((Date.now() - started) / 1000)
    logTitle.textContent = `Subiendo a R2… (${seconds}s)`
  }, 500)

  try {
    await flushSaves()
    logOutput.textContent = 'Ejecutando upload-artworks…\n'
    const res = await api('/api/upload', { method: 'POST' })
    clearInterval(timer)
    let text = res.output || '(sin salida)'
    if (res.ok) {
      const count = res.generatedCount ?? ''
      text += `\n\n✓ Listo. ${count} obra(s) en artworks.generated.json.`
      text += '\nAhora tocá "Publicar cambios" para commitear, pushear y que se vea en el sitio.'
      logTitle.textContent = 'Subida a R2 completada ✓'
      showBanner('Obras subidas a R2. Ahora tocá "Publicar cambios" para que se vean en el sitio.', 'success', 7000)
    } else {
      text += `\n\n✗ La subida falló (código ${res.code}).`
      logTitle.textContent = 'Error al subir a R2'
      showError('La subida a R2 falló. Mirá el detalle abajo.')
    }
    logOutput.textContent = text
    logOutput.scrollTop = 0
  } catch (err) {
    clearInterval(timer)
    logTitle.textContent = 'Error al subir a R2'
    logOutput.textContent = err.message
    showError(`Error al subir: ${err.message}`)
  } finally {
    uploadBtn.disabled = false
    uploadBtn.textContent = 'Subir a R2'
    await refreshGitStatus()
  }
}

async function publishChanges() {
  if (app.publishing) return
  if (!app.git?.hasChanges) {
    showBanner('No hay cambios para publicar.', 'info', 3000)
    return
  }

  app.publishing = true
  updatePublishButton()

  const panel = $('#logPanel')
  const logTitle = $('#logTitle')
  const logOutput = $('#logOutput')
  panel.classList.remove('hidden')
  logTitle.textContent = 'Publicando cambios (commit + push)…'
  logOutput.textContent = 'Ejecutando git add / commit / push…'

  try {
    const res = await api('/api/publish', { method: 'POST' })
    let text = res.output || '(sin salida)'
    if (res.ok) {
      if (res.nothingToPublish) {
        logTitle.textContent = 'No había cambios para publicar'
      } else {
        text += '\n\n✓ Publicado en GitHub. Cloudflare Workers Builds va a deployar el sitio en ~1 minuto.'
        logTitle.textContent = 'Cambios publicados ✓'
        showBanner('Cambios publicados. El sitio se actualiza en ~1 minuto.', 'success', 7000)
      }
    } else {
      text += `\n\n✗ No se pudo publicar (código ${res.code}).`
      logTitle.textContent = 'Error al publicar'
      showError('No se pudo publicar. Mirá el detalle abajo.')
    }
    logOutput.textContent = text
    logOutput.scrollTop = 0
  } catch (err) {
    logTitle.textContent = 'Error al publicar'
    logOutput.textContent = err.message
    showError(`Error al publicar: ${err.message}`)
  } finally {
    app.publishing = false
    updatePublishButton()
    await refreshGitStatus()
  }
}

function setupDragAndDrop() {
  const overlay = $('#dropOverlay')
  let depth = 0
  const hasFiles = (event) => Array.from(event.dataTransfer?.types || []).includes('Files')

  window.addEventListener('dragenter', (event) => {
    if (!hasFiles(event)) return
    event.preventDefault()
    depth++
    overlay.classList.add('visible')
  })
  window.addEventListener('dragover', (event) => {
    if (hasFiles(event)) event.preventDefault()
  })
  window.addEventListener('dragleave', (event) => {
    if (!hasFiles(event)) return
    depth = Math.max(0, depth - 1)
    if (depth === 0) overlay.classList.remove('visible')
  })
  window.addEventListener('drop', (event) => {
    if (!event.dataTransfer?.files?.length) return
    event.preventDefault()
    depth = 0
    overlay.classList.remove('visible')
    importFiles(event.dataTransfer.files, { kind: app.tab })
  })
}

async function pasteFromClipboard() {
  if (!navigator.clipboard?.read) {
    showError('Tu navegador no permite leer el portapapeles; usá Ctrl+V en esta ventana.')
    return
  }
  try {
    const items = await navigator.clipboard.read()
    const files = []
    for (const item of items) {
      const imageType = item.types.find((type) => type.startsWith('image/'))
      if (!imageType) continue
      const blob = await item.getType(imageType)
      files.push(new File([blob], `pasted${extensionForMime(imageType)}`, { type: imageType, lastModified: Date.now() }))
    }
    if (files.length === 0) {
      showError('El portapapeles no tiene una imagen. Copiá la imagen del post con clic derecho → Copiar imagen.')
      return
    }
    await importFiles(files, { kind: app.tab, fromClipboard: true })
  } catch {
    showError('No se pudo leer el portapapeles. Permití el acceso o copiá la imagen y usá Ctrl+V.')
  }
}

function setupPaste() {
  document.addEventListener('paste', (event) => {
    const data = event.clipboardData
    if (!data) return
    const items = Array.from(data.items || [])
    const imageFiles = items
      .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
      .map((item) => item.getAsFile())
      .filter(Boolean)
    if (imageFiles.length === 0) return
    const target = event.target
    const editable =
      target instanceof HTMLElement &&
      Boolean(target.closest('input, textarea, [contenteditable="true"]'))
    const hasPlainText = items.some((item) => item.kind === 'string' && item.type === 'text/plain')
    if (editable && hasPlainText) return
    event.preventDefault()
    importFiles(imageFiles, { kind: app.tab, fromClipboard: true })
  })
}

function init() {
  setupDragAndDrop()
  setupPaste()

  const fileInput = $('#fileInput')
  $('#addBtn').addEventListener('click', () => fileInput.click())
  fileInput.addEventListener('change', () => {
    if (fileInput.files?.length) importFiles(fileInput.files, { kind: app.tab })
    fileInput.value = ''
  })
  $('#pasteBtn').addEventListener('click', pasteFromClipboard)

  $('#uploadBtn').addEventListener('click', uploadToR2)
  $('#publishBtn').addEventListener('click', publishChanges)
  $('#logClose').addEventListener('click', () => $('#logPanel').classList.add('hidden'))

  $('#searchInput').addEventListener('input', (event) => {
    app.search = event.target.value
    renderList()
  })

  document.querySelectorAll('.filter-btn').forEach((button) => {
    button.addEventListener('click', () => {
      app.filter = button.dataset.filter
      document.querySelectorAll('.filter-btn').forEach((other) => {
        other.classList.toggle('active', other === button)
      })
      renderList()
    })
  })

  $('#artList').addEventListener('click', (event) => {
    const item = event.target.closest('button[data-file]')
    if (item) selectFile(item.dataset.file)
  })

  $('#detail').addEventListener('click', (event) => {
    if (event.target.closest('#emptyAddBtn')) fileInput.click()
    if (event.target.closest('#emptyPasteBtn')) pasteFromClipboard()
  })

  document.querySelectorAll('.tab').forEach((button) => {
    button.addEventListener('click', () => selectTab(button.dataset.tab))
  })

  window.addEventListener('beforeunload', () => {
    for (const timer of saveTimers.values()) clearTimeout(timer)
  })

  loadState().catch((err) => {
    showError(`No se pudo conectar con el servidor local: ${err.message}`)
    $('#stats').textContent = 'Sin conexión'
    $('#artList').innerHTML = '<p class="art-list-empty">Revisá que el etiquetador siga abierto en la ventana negra.</p>'
  })
}

init()

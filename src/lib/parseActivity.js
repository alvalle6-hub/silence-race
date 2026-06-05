// ── GPX parser ────────────────────────────────────────────────────────────────
// Usa getElementsByTagName en vez de querySelector para ignorar namespaces XML
// (Garmin Connect exporta con xmlns por defecto que rompe querySelector)
function getTag(node, tag) {
  return node.getElementsByTagName(tag)[0]
}
function getTags(node, tag) {
  return [...node.getElementsByTagName(tag)]
}

function parseGpx(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml')

  const trkpts = getTags(doc, 'trkpt')
  if (!trkpts.length) throw new Error('El archivo GPX no contiene puntos de ruta.')

  const name = getTag(doc, 'name')?.textContent?.trim() || null
  const typeTag = getTag(doc, 'type')?.textContent?.toLowerCase() || ''
  const sport = gpxSportMap(typeTag)

  const firstTime = getTag(trkpts[0], 'time')?.textContent
  const date = firstTime ? new Date(firstTime) : new Date()

  // Distancia acumulada con haversine
  // Ignoramos segmentos > 50m entre puntos consecutivos (pausas GPS)
  let distance_m = 0
  const times = trkpts.map(p => getTag(p, 'time')?.textContent ? new Date(getTag(p, 'time').textContent) : null)
  for (let i = 1; i < trkpts.length; i++) {
    const a = trkpts[i - 1], b = trkpts[i]
    const seg = haversine(
      parseFloat(a.getAttribute('lat')), parseFloat(a.getAttribute('lon')),
      parseFloat(b.getAttribute('lat')), parseFloat(b.getAttribute('lon'))
    )
    // Si el segmento es muy grande respecto al tiempo transcurrido, es una pausa
    const dt = times[i] && times[i - 1] ? (times[i] - times[i - 1]) / 1000 : 1
    if (dt > 0 && seg / dt < 6) { // max 6 m/s (~22 km/h) para running
      distance_m += seg
    }
  }

  // Tiempo en movimiento: suma solo segmentos donde hay movimiento real
  let duration_s = 0
  for (let i = 1; i < trkpts.length; i++) {
    if (!times[i] || !times[i - 1]) continue
    const dt = (times[i] - times[i - 1]) / 1000
    const a = trkpts[i - 1], b = trkpts[i]
    const seg = haversine(
      parseFloat(a.getAttribute('lat')), parseFloat(a.getAttribute('lon')),
      parseFloat(b.getAttribute('lat')), parseFloat(b.getAttribute('lon'))
    )
    // Solo cuenta como tiempo en movimiento si la velocidad supera 0.3 m/s (~1 km/h)
    if (dt > 0 && seg / dt > 0.3 && dt < 30) {
      duration_s += dt
    }
  }
  duration_s = Math.round(duration_s)

  // Desnivel con suavizado: media móvil de 10 puntos + umbral mínimo de 0.5m
  const rawEles = trkpts.map(p => parseFloat(getTag(p, 'ele')?.textContent || '0'))
  const smoothed = rawEles.map((_, i) => {
    const window = rawEles.slice(Math.max(0, i - 5), i + 6)
    return window.reduce((s, v) => s + v, 0) / window.length
  })
  let elevation_gain_m = 0
  for (let i = 1; i < smoothed.length; i++) {
    const diff = smoothed[i] - smoothed[i - 1]
    if (diff > 0.5) elevation_gain_m += diff
  }

  const avg_speed_ms = duration_s && distance_m ? distance_m / duration_s : null

  return {
    name,
    sport,
    date,
    distance_m: Math.round(distance_m),
    duration_s,
    avg_speed_ms,
    elevation_gain_m: Math.round(elevation_gain_m),
    file_type: 'gpx',
  }
}

function gpxSportMap(type) {
  if (type.includes('swim'))                          return 'swimming'
  if (type.includes('cycl') || type.includes('bik') || type.includes('ride')) return 'cycling'
  if (type.includes('run'))                           return 'running'
  if (type.includes('triath'))                        return 'triathlon'
  if (type.includes('climb'))                         return 'climbing'
  return 'running'
}

// ── FIT parser (browser-native, sin dependencias) ─────────────────────────────
// Implementación mínima del protocolo FIT para extraer datos de sesión
const FIT_SPORT_MAP = {
  0: 'running', 1: 'cycling', 5: 'swimming', 8: 'running',
  11: 'running', 13: 'cycling', 17: 'triathlon',
}

function parseFit(buffer) {
  const bytes = new Uint8Array(buffer)

  // Validar cabecera FIT
  const headerSize = bytes[0]
  const magic = String.fromCharCode(bytes[4], bytes[5], bytes[6], bytes[7])
  if (magic !== '.FIT') throw new Error('Archivo FIT no válido.')

  // Buscar registros de tipo "session" (mensaje 18) en modo simplificado
  // Extraemos distancia, tiempo y deporte de los campos más comunes
  let distance_m = null
  let duration_s = null
  let sport = 'running'
  let date = new Date()
  let elevation_gain_m = null

  let i = headerSize
  const localMsgDefs = {}

  while (i < bytes.length - 2) {
    const recordHeader = bytes[i]
    const isCompressed = (recordHeader & 0x80) !== 0
    const isDefinition = !isCompressed && (recordHeader & 0x40) !== 0
    const localMsgNum = isCompressed ? (recordHeader >> 5) & 0x03 : recordHeader & 0x0F

    if (isDefinition) {
      i++ // reserved
      i++ // architecture
      const arch = bytes[i - 1] // 0=little, 1=big
      const globalMsgNum = arch === 0
        ? bytes[i] | (bytes[i + 1] << 8)
        : (bytes[i] << 8) | bytes[i + 1]
      i += 2
      const numFields = bytes[i++]
      const fields = []
      for (let f = 0; f < numFields; f++) {
        fields.push({ num: bytes[i], size: bytes[i + 1], type: bytes[i + 2] })
        i += 3
      }
      localMsgDefs[localMsgNum] = { globalMsgNum, arch, fields }
      i++ // next record header
      continue
    }

    if (isCompressed) { i++; continue }

    i++ // move past header
    const def = localMsgDefs[localMsgNum]
    if (!def) continue

    const msgStart = i
    // global msg 18 = session
    if (def.globalMsgNum === 18) {
      let offset = 0
      for (const field of def.fields) {
        const val = readField(bytes, msgStart + offset, field.size, def.arch)
        // field 7 = total_distance (cm), field 9 = total_timer_time (ms/1000)
        // field 5 = sport, field 2 = start_time, field 22 = total_ascent
        if (field.num === 7 && val !== 0xFFFFFFFF) distance_m = Math.round(val / 100)
        if (field.num === 9 && val !== 0xFFFFFFFF) duration_s = Math.round(val / 1000)
        if (field.num === 5 && val < 255) sport = FIT_SPORT_MAP[val] ?? 'running'
        if (field.num === 2 && val !== 0xFFFFFFFF) date = new Date((val + 631065600) * 1000) // FIT epoch → Unix
        if (field.num === 22 && val !== 0xFFFF) elevation_gain_m = val
        offset += field.size
      }
    }

    // Avanzar tamaño total del mensaje
    const totalSize = def.fields.reduce((s, f) => s + f.size, 0)
    i = msgStart + totalSize
  }

  const avg_speed_ms = duration_s && distance_m ? distance_m / duration_s : null

  return { name: null, sport, date, distance_m, duration_s, avg_speed_ms, elevation_gain_m, file_type: 'fit' }
}

function readField(bytes, offset, size, arch) {
  if (offset + size > bytes.length) return 0
  if (size === 1) return bytes[offset]
  if (size === 2) return arch === 0
    ? bytes[offset] | (bytes[offset + 1] << 8)
    : (bytes[offset] << 8) | bytes[offset + 1]
  if (size === 4) return arch === 0
    ? bytes[offset] | (bytes[offset + 1] << 8) | (bytes[offset + 2] << 16) | (bytes[offset + 3] << 24)
    : (bytes[offset] << 24) | (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]
  return 0
}

// ── GPX → ruta para mapa ─────────────────────────────────────────────────────
// Extrae coordenadas muestreadas (máx 500 puntos para no sobrecargar Supabase)
export function parseGpxRoute(text) {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  const trkpts = getTags(doc, 'trkpt')
  if (!trkpts.length) return []

  const step = Math.max(1, Math.floor(trkpts.length / 500))
  const points = []
  for (let i = 0; i < trkpts.length; i += step) {
    points.push({
      lat: parseFloat(trkpts[i].getAttribute('lat')),
      lon: parseFloat(trkpts[i].getAttribute('lon')),
    })
  }
  // Asegurar que el último punto está incluido
  const last = trkpts[trkpts.length - 1]
  points.push({ lat: parseFloat(last.getAttribute('lat')), lon: parseFloat(last.getAttribute('lon')) })
  return points
}

// ── Main export ───────────────────────────────────────────────────────────────
export async function parseActivityFile(file) {
  const ext = file.name.split('.').pop().toLowerCase()
  if (ext === 'gpx') {
    const text = await file.text()
    return parseGpx(text)
  }
  if (ext === 'fit') {
    const buffer = await file.arrayBuffer()
    return parseFit(buffer)
  }
  throw new Error('Formato no soportado. Sube un archivo .fit o .gpx')
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371000
  const φ1 = lat1 * Math.PI / 180, φ2 = lat2 * Math.PI / 180
  const Δφ = (lat2 - lat1) * Math.PI / 180
  const Δλ = (lon2 - lon1) * Math.PI / 180
  const a = Math.sin(Δφ / 2) ** 2 + Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

// ── Formatters ────────────────────────────────────────────────────────────────
export function fmtDistance(m) {
  if (m == null) return '—'
  return m >= 1000 ? `${(m / 1000).toFixed(2)} km` : `${m} m`
}

export function fmtDuration(s) {
  if (s == null) return '—'
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`
  return `${m}:${sec.toString().padStart(2, '0')}`
}

export function fmtPace(avg_speed_ms, sport) {
  if (!avg_speed_ms || avg_speed_ms === 0) return '—'
  if (sport === 'cycling' || sport === 'triathlon') {
    return `${(avg_speed_ms * 3.6).toFixed(1)} km/h`
  }
  if (sport === 'swimming') {
    const secPer100m = 100 / avg_speed_ms
    const m = Math.floor(secPer100m / 60)
    const s = Math.round(secPer100m % 60)
    return `${m}:${s.toString().padStart(2, '0')} /100m`
  }
  const secPerKm = 1000 / avg_speed_ms
  const m = Math.floor(secPerKm / 60)
  const s = Math.round(secPerKm % 60)
  return `${m}:${s.toString().padStart(2, '0')} /km`
}

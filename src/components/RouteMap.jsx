import { useEffect, useRef } from 'react'
import L from 'leaflet'

// Fix icono por defecto de Leaflet con Vite
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

export default function RouteMap({ points, height = 280 }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)

  useEffect(() => {
    if (!containerRef.current || !points?.length) return

    // Si ya hay mapa, destrúyelo antes de recrear
    if (mapRef.current) {
      mapRef.current.remove()
      mapRef.current = null
    }

    const map = L.map(containerRef.current, { zoomControl: true, scrollWheelZoom: false })
    mapRef.current = map

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap',
      maxZoom: 18,
    }).addTo(map)

    const latlngs = points.map(p => [p.lat, p.lon])
    const polyline = L.polyline(latlngs, { color: '#0ea5e9', weight: 3, opacity: 0.85 }).addTo(map)

    // Marcadores inicio / fin
    L.circleMarker(latlngs[0], { radius: 7, color: '#22c55e', fillColor: '#22c55e', fillOpacity: 1 })
      .bindTooltip('Inicio').addTo(map)
    L.circleMarker(latlngs[latlngs.length - 1], { radius: 7, color: '#ef4444', fillColor: '#ef4444', fillOpacity: 1 })
      .bindTooltip('Fin').addTo(map)

    map.fitBounds(polyline.getBounds(), { padding: [16, 16] })

    return () => { map.remove(); mapRef.current = null }
  }, [points])

  if (!points?.length) return null

  return (
    <div
      ref={containerRef}
      style={{ height }}
      className="w-full rounded-xl overflow-hidden border border-slate-200 z-0"
    />
  )
}

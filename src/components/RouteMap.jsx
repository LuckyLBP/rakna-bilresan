import { useMemo, useEffect, useState } from 'react'
import { MapContainer, Polyline, Marker, useMap } from 'react-leaflet'
import L from 'leaflet'


// Fix Leaflet default marker icons (broken with Vite bundling)
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl:       'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl:     'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
})

// OpenFreeMap Positron vector basemap – free, no API key
function BaseMap({onFailure}) {
  const map = useMap()
  useEffect(() => {
    let layer, cancelled = false
    // Loaded on demand so MapLibre stays out of the initial bundle
    Promise.all([
      import('@maplibre/maplibre-gl-leaflet'),
      import('maplibre-gl'),
      import('maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'),
      import('maplibre-gl/dist/maplibre-gl.css'),
    ]).then(([{ maplibreGL }, { setWorkerUrl }, { default: workerUrl }]) => {
      if (cancelled) return
      // Vite bundles MapLibre, so point it at the separately built worker
      setWorkerUrl(workerUrl)
      layer = maplibreGL({ style: 'https://tiles.openfreemap.org/styles/positron' }).addTo(map)
      // Show Swedish place names (falls back to the local name)
      const ml = layer.getMaplibreMap()
      ml.on('error', () => { if (!cancelled && !ml.isStyleLoaded()) onFailure(true) })
      ml.once('load', () => {
        if (cancelled) return
        onFailure(false)
        for (const l of ml.getStyle().layers) {
          const field = l.layout?.['text-field']
          if (field && JSON.stringify(field).includes('"name')) {
            ml.setLayoutProperty(l.id, 'text-field', ['coalesce', ['get', 'name:sv'], ['get', 'name']])
          }
        }
      })
    }).catch(() => { if (!cancelled) onFailure(true) })
    return () => {
      cancelled = true
      if (layer) map.removeLayer(layer)
    }
  }, [map,onFailure])
  return null
}

const startIcon = L.divIcon({
  className: '',
  html: `<div style="width:14px;height:14px;background:#F5B700;border-radius:50%;border:3px solid #fff;box-shadow:0 0 0 2px #F5B700,0 2px 6px rgba(0,0,0,.3)"></div>`,
  iconSize: [14, 14],
  iconAnchor: [7, 7],
})

const endIcon = L.divIcon({
  className: '',
  html: `<div style="width:13px;height:13px;background:#0C2340;border-radius:2px;border:3px solid #fff;box-shadow:0 0 0 2px #0C2340,0 2px 6px rgba(0,0,0,.3)"></div>`,
  iconSize: [13, 13],
  iconAnchor: [6.5, 6.5],
})

// Fits the map to show the whole route
// Stable string dep so fitBounds only fires when coords actually change
function FitBounds({ start, end }) {
  const map = useMap()
  const boundsKey = `${start[0]},${start[1]},${end[0]},${end[1]}`
  useEffect(() => {
    map.fitBounds([start, end], { padding: [40, 40], animate: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundsKey])
  return null
}

/* ── RouteMap ──────────────────────────────────────────── */
export default function RouteMap({ startCoords, endCoords, geometry, status }) {
  const [unavailable, setUnavailable] = useState(false)
  const startPos = useMemo(
    () => [startCoords.lat, startCoords.lon],
    [startCoords.lat, startCoords.lon]
  )
  const endPos = useMemo(
    () => [endCoords.lat, endCoords.lon],
    [endCoords.lat, endCoords.lon]
  )
  const routePositions = useMemo(
    () => geometry?.coordinates.map(([lon, lat]) => [lat, lon]) ?? null,
    [geometry]
  )

  return (
    <div className="map-card">
      {/* map-canvas anchors the status pill and credit to the map itself, not the buttons below it */}
      <div className="map-canvas">
      <MapContainer
        center={startPos}
        zoom={8}
        zoomControl={true}
        attributionControl={false}
      >
        <BaseMap onFailure={setUnavailable} />
        {routePositions && (
          <Polyline
            positions={routePositions}
            pathOptions={{ color: '#0C2340', weight: 4, opacity: 0.85, lineCap: 'round', lineJoin: 'round' }}
          />
        )}
        <Marker position={startPos} icon={startIcon} />
        <Marker position={endPos}   icon={endIcon}   />
        <FitBounds start={startPos} end={endPos} />
      </MapContainer>
      {unavailable && status === 'idle' && <div className="map-status map-status-err" role="status">Kartbakgrunden saknas. Kontrollera rutten i en kartapp.</div>}
      {status === 'loading' && <div className="map-status" role="status">Hämtar rutt…</div>}
      {status === 'error' && <div className="map-status map-status-err" role="status">Kunde inte visa rutten. Prova igen eller ange sträckan själv.</div>}
      <div className="map-attribution">
        <a href="https://openfreemap.org" target="_blank" rel="noopener noreferrer">OpenFreeMap</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>
      </div>
      </div>
    </div>
  )
}

import { useState } from 'react'
import './App.css'

function App() {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('idle')
  const [location, setLocation] = useState(null)
  const [error, setError] = useState('')

  function closePopup() {
    setOpen(false)
  }

  function handleOpenDocument() {
    setOpen(true)
    setLocation(null)
    setError('')

    if (!navigator.geolocation) {
      setStatus('error')
      setError('Location is not available in this browser.')
      return
    }

    setStatus('loading')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        })
        setStatus('ready')
      },
      (positionError) => {
        setStatus('error')
        setError(locationErrorMessage(positionError))
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    )
  }

  return (
    <main className="home">
      <h1>Home</h1>
      <p>Open document requests this device&apos;s location and shows the latitude and longitude.</p>
      <button type="button" onClick={handleOpenDocument}>
        Open document
      </button>

      {open && (
        <div className="popup-backdrop" onClick={closePopup}>
          <div
            className="popup"
            role="dialog"
            aria-modal="true"
            aria-labelledby="location-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="location-title">Your location</h2>
            {status === 'loading' && <p>Waiting for this device&apos;s location…</p>}
            {status === 'ready' && location && (
              <dl>
                <div>
                  <dt>Latitude</dt>
                  <dd>{location.latitude.toFixed(6)}</dd>
                </div>
                <div>
                  <dt>Longitude</dt>
                  <dd>{location.longitude.toFixed(6)}</dd>
                </div>
                <div>
                  <dt>Accuracy</dt>
                  <dd>{Math.round(location.accuracy)} m</dd>
                </div>
              </dl>
            )}
            {status === 'error' && <p className="popup-error">{error}</p>}
            <button type="button" onClick={closePopup}>
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  )
}

function locationErrorMessage(error) {
  if (error?.code === 1) {
    return 'Location permission is blocked. Allow location for this site in the browser settings, then try again.'
  }
  if (error?.code === 2) {
    return 'This device could not determine a location. Turn on location services and try again.'
  }
  return 'The location request timed out. Allow location when asked and try again.'
}

export default App

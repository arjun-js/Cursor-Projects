import { useEffect, useState } from 'react'
import sampleImage from './assets/Sample.jpeg'
import './App.css'

function App() {
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState('idle')
  const [coords, setCoords] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    shareLocation();
  }, []);

  useEffect(() => {
    if (!open) return undefined

    function onKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  function closePopup() {
    setOpen(false)
  }

  function shareLocation() {
    setOpen(true)
    setCoords(null)
    setError('')

    if (!navigator.geolocation) {
      setStatus('error')
      setError('This browser cannot read the device location.')
      return
    }

    setStatus('loading')
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const nextCoords = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }
        setCoords(nextCoords)
        sendCoordinates(nextCoords)
      },
      (positionError) => {
        setStatus('error')
        setError(locationErrorMessage(positionError))
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    )
  }

  async function sendCoordinates(nextCoords) {
    setStatus('saving')
    try {
      const databaseUrl = import.meta.env.VITE_FIREBASE_DATABASE_URL?.replace(/\/+$/, '')
      if (!databaseUrl) {
        throw new Error('Firebase is not configured.')
      }
      const response = await fetch(`${databaseUrl}/locations.json`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: nextCoords.latitude,
          longitude: nextCoords.longitude,
          createdAt: new Date().toISOString(),
        }),
      })
      const payload = await response.json().catch(() => ({}))
      if (!response.ok) {
        const message = typeof payload.error === 'string' ? payload.error : ''
        throw new Error(
          /permission/i.test(message)
            ? 'Firebase refused the write. Allow writes to locations in the database rules.'
            : message || 'The location could not be saved.',
        )
      }
      if (!payload.name) {
        throw new Error('Firebase did not confirm that the location was saved.')
      }
      setStatus('saved')
    } catch (sendError) {
      setStatus('send-error')
      setError(sendError.message || 'The location could not be saved.')
    }
  }

  return (
    <main className="home">
      <h1>Court Notice</h1>
      <img
        className="sample-image"
        src={sampleImage}
        alt="Return memo report from State Bank of India"
      />
    </main>
  )
}

function formatCoordinate(value) {
  return value.toFixed(6)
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


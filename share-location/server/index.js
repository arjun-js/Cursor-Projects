import { createServer } from 'node:http'
import { existsSync, readFileSync } from 'node:fs'

loadEnvFile('.env')

const PORT = Number(process.env.PORT) || 3001

const server = createServer(async (req, res) => {
  if (req.method !== 'POST' || req.url !== '/api/location') {
    sendJson(res, 404, { saved: false, error: 'Not found.' })
    return
  }

  try {
    const body = await readJson(req)
    const latitude = parseCoordinate(body.latitude, 'Latitude', -90, 90)
    const longitude = parseCoordinate(body.longitude, 'Longitude', -180, 180)
    const id = await saveLocation(latitude, longitude)
    sendJson(res, 200, { saved: true, id })
  } catch (error) {
    const status = Number.isInteger(error.status) ? error.status : 500
    sendJson(res, status, {
      saved: false,
      error: error.message || 'Could not save the location.',
    })
  }
})

server.listen(PORT, () => {
  console.log(`Location API listening on http://localhost:${PORT}`)
})

async function saveLocation(latitude, longitude) {
  const databaseUrl = process.env.FIREBASE_DATABASE_URL?.replace(/\/+$/, '')
  if (!databaseUrl) {
    throw httpError(
      'Firebase is not configured. Set FIREBASE_DATABASE_URL to your Realtime Database URL.',
      503,
    )
  }

  const url = new URL(`${databaseUrl}/locations.json`)
  if (process.env.FIREBASE_DATABASE_SECRET) {
    url.searchParams.set('auth', process.env.FIREBASE_DATABASE_SECRET)
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      latitude,
      longitude,
      createdAt: new Date().toISOString(),
    }),
  })
  const payload = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw httpError(firebaseErrorMessage(payload), 502)
  }
  if (!payload.name) {
    throw httpError('Firebase did not confirm that the location was saved.', 502)
  }
  return payload.name
}

function firebaseErrorMessage(payload) {
  const message = typeof payload.error === 'string' ? payload.error : ''
  if (/permission/i.test(message)) {
    return 'Firebase refused the write. Allow writes to /locations in the Realtime Database rules, or set FIREBASE_DATABASE_SECRET.'
  }
  return message || 'Could not save the location to Firebase.'
}

function parseCoordinate(value, name, min, max) {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number) || number < min || number > max) {
    throw httpError(`${name} must be a number between ${min} and ${max}.`, 400)
  }
  return number
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let size = 0
    req.on('data', (chunk) => {
      size += chunk.length
      if (size > 10_000) {
        reject(httpError('Request body is too large.', 413))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8')
      if (!raw) {
        resolve({})
        return
      }
      try {
        resolve(JSON.parse(raw))
      } catch {
        reject(httpError('Request body must be JSON.', 400))
      }
    })
    req.on('error', () => reject(httpError('Could not read the request.', 400)))
  })
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload)
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
  })
  res.end(body)
}

function httpError(message, status) {
  const error = new Error(message)
  error.status = status
  return error
}

function loadEnvFile(path) {
  if (!existsSync(path)) return
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const separator = trimmed.indexOf('=')
    if (separator === -1) continue
    const key = trimmed.slice(0, separator).trim()
    let value = trimmed.slice(separator + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }
    if (process.env[key] === undefined) process.env[key] = value
  }
}

# Eve — Health Management MVP

A simple full-stack app to log health measurements and view them later.

## Stack

- **Frontend:** React + Vite
- **Backend:** Node.js + Express
- **Storage:** JSON file (`server/data/records.json`)

## Quick start

```bash
cd Eve
npm run install:all
npm run dev
```

- App UI: http://localhost:5173
- API: http://localhost:3001

## Features (MVP)

- Add health records (date, type, value, unit, notes)
- View all records sorted by date (newest first)
- Delete records
- Supported types: blood pressure, weight, heart rate, blood sugar, temperature, other

## API

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Health check |
| GET | `/api/records` | List all records |
| POST | `/api/records` | Create a record |
| DELETE | `/api/records/:id` | Delete a record |

### Create record body

```json
{
  "date": "2026-07-26",
  "type": "blood_pressure",
  "value": "120/80",
  "unit": "mmHg",
  "notes": "Morning reading"
}
```

## Production build

```bash
npm run build
npm start
```

The server serves the built React app from `client/dist`.

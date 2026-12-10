import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { createRecord, deleteRecord, getAllRecords } from "./store.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = process.env.PORT || 3001;
const app = express();

app.use(cors());
app.use(express.json());

const RECORD_TYPES = [
  "blood_pressure",
  "weight",
  "heart_rate",
  "blood_sugar",
  "temperature",
  "other",
];

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "Eve" });
});

app.get("/api/record-types", (_req, res) => {
  res.json(RECORD_TYPES);
});

app.get("/api/records", async (_req, res) => {
  try {
    const records = await getAllRecords();
    res.json(records);
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to load records" });
  }
});

app.post("/api/records", async (req, res) => {
  const { date, type, value, unit, notes } = req.body ?? {};

  if (!date || !type || !value) {
    return res.status(400).json({
      error: "Date, type, and value are required.",
    });
  }

  if (!RECORD_TYPES.includes(type)) {
    return res.status(400).json({
      error: `Invalid type. Must be one of: ${RECORD_TYPES.join(", ")}`,
    });
  }

  try {
    const record = await createRecord({ date, type, value, unit, notes });
    res.status(201).json(record);
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to save record" });
  }
});

app.delete("/api/records/:id", async (req, res) => {
  try {
    const removed = await deleteRecord(req.params.id);
    if (!removed) {
      return res.status(404).json({ error: "Record not found" });
    }
    res.json({ ok: true, id: removed.id });
  } catch (err) {
    res.status(500).json({ error: err.message || "Failed to delete record" });
  }
});

const clientDist = path.join(__dirname, "../client/dist");
app.use(express.static(clientDist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api")) return next();
  res.sendFile(path.join(clientDist, "index.html"), (err) => {
    if (err) next();
  });
});

app.listen(PORT, () => {
  console.log(`Eve API listening on http://localhost:${PORT}`);
});

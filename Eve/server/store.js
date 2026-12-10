import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import crypto from "crypto";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_FILE = path.join(__dirname, "data", "records.json");

async function ensureDataFile() {
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });
  try {
    await fs.access(DATA_FILE);
  } catch {
    await fs.writeFile(DATA_FILE, "[]", "utf-8");
  }
}

async function readRecords() {
  await ensureDataFile();
  const raw = await fs.readFile(DATA_FILE, "utf-8");
  return JSON.parse(raw);
}

async function writeRecords(records) {
  await ensureDataFile();
  await fs.writeFile(DATA_FILE, JSON.stringify(records, null, 2), "utf-8");
}

export async function getAllRecords() {
  const records = await readRecords();
  return records.sort((a, b) => new Date(b.date) - new Date(a.date));
}

export async function createRecord({ date, type, value, unit, notes }) {
  const records = await readRecords();
  const record = {
    id: crypto.randomUUID(),
    date,
    type,
    value,
    unit: unit || "",
    notes: notes || "",
    createdAt: new Date().toISOString(),
  };
  records.push(record);
  await writeRecords(records);
  return record;
}

export async function deleteRecord(id) {
  const records = await readRecords();
  const index = records.findIndex((r) => r.id === id);
  if (index === -1) return null;
  const [removed] = records.splice(index, 1);
  await writeRecords(records);
  return removed;
}

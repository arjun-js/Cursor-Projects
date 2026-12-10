import { useCallback, useEffect, useState } from "react";
import "./App.css";

const TYPE_LABELS = {
  blood_pressure: "Blood Pressure",
  weight: "Weight",
  heart_rate: "Heart Rate",
  blood_sugar: "Blood Sugar",
  temperature: "Temperature",
  other: "Other",
};

const TYPE_UNITS = {
  blood_pressure: "mmHg",
  weight: "kg",
  heart_rate: "bpm",
  blood_sugar: "mg/dL",
  temperature: "°F",
  other: "",
};

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(dateStr) {
  return new Date(dateStr + "T12:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function App() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const [form, setForm] = useState({
    date: todayISO(),
    type: "blood_pressure",
    value: "",
    unit: TYPE_UNITS.blood_pressure,
    notes: "",
  });

  const loadRecords = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/records");
      if (!res.ok) throw new Error("Failed to load records");
      setRecords(await res.json());
    } catch {
      setError("Could not load records. Is the server running?");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  function updateField(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "type") {
        next.unit = TYPE_UNITS[value] || "";
      }
      return next;
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const res = await fetch("/api/records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save record");

      setRecords((prev) => [data, ...prev]);
      setForm({
        date: todayISO(),
        type: form.type,
        value: "",
        unit: TYPE_UNITS[form.type] || "",
        notes: "",
      });
      setSuccess("Record saved successfully.");
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    setError(null);
    try {
      const res = await fetch(`/api/records/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to delete");
      }
      setRecords((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="app">
      <header className="header">
        <div className="logo" aria-hidden="true">
          E
        </div>
        <div>
          <h1>Eve</h1>
          <p className="subtitle">Track and review your health measurements in one place.</p>
        </div>
      </header>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {success && (
        <div className="alert alert-success" role="status">
          {success}
        </div>
      )}

      <div className="layout">
        <section className="panel">
          <h2>Add health record</h2>
          <form className="record-form" onSubmit={handleSubmit}>
            <div className="field">
              <label htmlFor="date">Date</label>
              <input
                id="date"
                type="date"
                value={form.date}
                onChange={(e) => updateField("date", e.target.value)}
                required
              />
            </div>

            <div className="field">
              <label htmlFor="type">Measurement type</label>
              <select
                id="type"
                value={form.type}
                onChange={(e) => updateField("type", e.target.value)}
              >
                {Object.entries(TYPE_LABELS).map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-row">
              <div className="field">
                <label htmlFor="value">Value</label>
                <input
                  id="value"
                  type="text"
                  placeholder={form.type === "blood_pressure" ? "120/80" : "Enter value"}
                  value={form.value}
                  onChange={(e) => updateField("value", e.target.value)}
                  required
                />
              </div>
              <div className="field">
                <label htmlFor="unit">Unit</label>
                <input
                  id="unit"
                  type="text"
                  placeholder="e.g. mmHg"
                  value={form.unit}
                  onChange={(e) => updateField("unit", e.target.value)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="notes">Notes (optional)</label>
              <textarea
                id="notes"
                rows={2}
                placeholder="Morning reading, after exercise, etc."
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
              />
            </div>

            <button type="submit" className="submit-btn" disabled={saving || !form.value.trim()}>
              {saving ? "Saving…" : "Save record"}
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="list-header">
            <h2>Your records</h2>
            <span className="badge">{records.length}</span>
          </div>

          {loading ? (
            <div className="loading">Loading records…</div>
          ) : records.length === 0 ? (
            <div className="empty-state">
              <p>No health records yet. Add your first measurement above.</p>
            </div>
          ) : (
            <ul className="record-list">
              {records.map((record) => (
                <li key={record.id} className="record-item">
                  <div className="record-main">
                    <span className="record-type">{TYPE_LABELS[record.type] || record.type}</span>
                    <span className="record-value">
                      {record.value}
                      {record.unit ? ` ${record.unit}` : ""}
                    </span>
                    <span className="record-meta">{formatDate(record.date)}</span>
                  </div>
                  <button
                    type="button"
                    className="delete-btn"
                    onClick={() => handleDelete(record.id)}
                    aria-label={`Delete ${TYPE_LABELS[record.type]} record`}
                  >
                    Delete
                  </button>
                  {record.notes && <p className="record-notes">{record.notes}</p>}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

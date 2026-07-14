import { useState } from "react";

export default function SessionForm({ onAdd }) {
  const initialForm = { subject: "", topic: "", hours: "", date: "", confidence: "", marks: "", notes: "" };
  const [form, setForm] = useState(initialForm);
  const change = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  const submit = (event) => {
    event.preventDefault();
    if (!form.subject || !form.hours || !form.date) return;
    const year = Number(form.date.slice(0, 4));
    if (year < 2000 || year > 2100) {
      alert(`That date's year looks off (${form.date}). Please re-pick the date using the calendar icon.`);
      return;
    }
    onAdd({ subject: form.subject.trim(), topic: form.topic.trim(), hours: Number(form.hours), date: form.date,
      confidence: form.confidence ? Number(form.confidence) : undefined, marks: form.marks ? Number(form.marks) : undefined, notes: form.notes.trim() });
    setForm(initialForm);
  };

  return <form onSubmit={submit} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
    <input className="border rounded p-2" placeholder="Subject *" value={form.subject} onChange={change("subject")} />
    <input className="border rounded p-2" placeholder="Topic (e.g. Arrays)" value={form.topic} onChange={change("topic")} />
    <input className="border rounded p-2" type="number" min="0" step="0.25" placeholder="Hours *" value={form.hours} onChange={change("hours")} />
    <input className="border rounded p-2" type="date" min="2000-01-01" max="2100-12-31" value={form.date} onChange={change("date")} />
    <select className="border rounded p-2" value={form.confidence} onChange={change("confidence")}><option value="">Confidence (optional)</option>{[1, 2, 3, 4, 5].map((value) => <option key={value} value={value}>{value}/5</option>)}</select>
    <input className="border rounded p-2" type="number" min="0" max="100" placeholder="Marks % (optional)" value={form.marks} onChange={change("marks")} />
    <input className="border rounded p-2 sm:col-span-2" maxLength="1000" placeholder="Short notes (optional)" value={form.notes} onChange={change("notes")} />
    <button type="submit" className="bg-indigo-600 text-white rounded p-2 hover:bg-indigo-700">Add Session</button>
  </form>;
}

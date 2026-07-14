export default function SessionList({ sessions, onDelete }) {
  if (!sessions.length) return <p className="text-gray-500">No study sessions yet.</p>;
  return <ul className="divide-y">{sessions.map((session) => <li key={session._id} className="flex items-center justify-between py-2 gap-3">
    <div className="text-sm sm:text-base"><span className="font-medium">{session.subject}</span>{session.topic ? ` — ${session.topic}` : ""} — {session.hours}h on {session.date}{session.marks !== undefined ? ` — Marks: ${session.marks}%` : ""}</div>
    <button onClick={() => onDelete(session._id)} className="text-red-500 hover:text-red-700 text-sm">Delete</button>
  </li>)}</ul>;
}

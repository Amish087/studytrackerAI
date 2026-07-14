const date = (value) => new Date(`${value}T00:00:00`);

// Use the local calendar date (not UTC) so "today" matches what the browser's
// date picker and the user's clock actually show, regardless of timezone.
function toLocalDateString(d) {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getDateRange(days = 7) {
  const end = new Date(); const start = new Date();
  start.setDate(end.getDate() - (Number(days) - 1));
  return { from: toLocalDateString(start), to: toLocalDateString(end) };
}

export function buildStudySummary(sessions) {
  const subjects = {};
  for (const session of sessions) {
    const item = subjects[session.subject] ||= { subject: session.subject, hours: 0, sessions: 0, topics: [], confidence: [], marks: [], lastStudied: session.date };
    item.hours += Number(session.hours || 0); item.sessions += 1;
    if (session.topic && !item.topics.includes(session.topic)) item.topics.push(session.topic);
    if (Number.isFinite(session.confidence)) item.confidence.push(session.confidence);
    if (Number.isFinite(session.marks)) item.marks.push(session.marks);
    if (date(session.date) > date(item.lastStudied)) item.lastStudied = session.date;
  }
  return Object.values(subjects).map((item) => ({ ...item, hours: Number(item.hours.toFixed(2)),
    averageConfidence: item.confidence.length ? Number((item.confidence.reduce((sum, value) => sum + value, 0) / item.confidence.length).toFixed(1)) : null,
    averageMarks: item.marks.length ? Number((item.marks.reduce((sum, value) => sum + value, 0) / item.marks.length).toFixed(1)) : null }));
}

export function createDeterministicRecommendations(sessions) {
  const summary = buildStudySummary(sessions); if (!summary.length) return [];
  const averageHours = summary.reduce((sum, item) => sum + item.hours, 0) / summary.length;
  return summary.map((item) => {
    const reasons = []; let priority = 0;
    if (item.hours < averageHours * 0.6) { priority += 2; reasons.push("has received noticeably less study time than your other subjects"); }
    if (item.averageMarks !== null && item.averageMarks < 60) { priority += 3; reasons.push("has an average recorded mark below 60%"); }
    if (item.averageConfidence !== null && item.averageConfidence <= 2.5) { priority += 2; reasons.push("has low self-reported confidence"); }
    if (!reasons.length) { priority = 1; reasons.push("is progressing steadily and needs regular revision"); }
    return { subject: item.subject, priority, reasons, suggestedHours: Math.max(1, Math.ceil(averageHours - item.hours + 1)) };
  }).sort((a, b) => b.priority - a.priority);
}
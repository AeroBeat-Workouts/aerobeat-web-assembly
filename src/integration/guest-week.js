// Guest progress belongs to this browser, never to a signed-in athlete.
const key = 'aerobeat.guest.week';

export function guestWeek(storage, { goalDays, completed = false } = {}, now = new Date()) {
  const today = (now.getDay() + 6) % 7;
  const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - today).toDateString();
  let saved;
  try { saved = JSON.parse(storage?.getItem(key) ?? 'null'); } catch { /* No readable local data. */ }
  const goal = goalDays ?? saved?.goalDays;
  const days = Array.from({ length: 7 }, (_, i) => (completed && i === today) ||
    (saved?.monday === monday && saved.days?.[i] === true));
  const week = { monday, days, goalDays: Number.isInteger(goal) && goal >= 1 && goal <= 7 ? goal : 3 };
  if (completed || goalDays != null) storage.setItem(key, JSON.stringify(week));
  return { ...week, completedDays: days.filter(Boolean).length };
}

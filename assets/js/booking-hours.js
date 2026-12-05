const nairobi = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
});

export function bookingWindow(now = new Date()) {
  const parts = Object.fromEntries(nairobi.formatToParts(now).map(({ type, value }) => [type, value]));
  const today = parts.year + "-" + parts.month + "-" + parts.day;
  const limit = new Date(today + "T00:00:00Z");
  limit.setUTCMonth(limit.getUTCMonth() + 3);
  const minutesNow = Number(parts.hour) * 60 + Number(parts.minute) + Number(parts.second) / 60;
  return { today, lastDay: limit.toISOString().slice(0, 10), minutesNow };
}

export function bookingTimes(date, service, now = new Date()) {
  const { today, lastDay, minutesNow } = bookingWindow(now);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date < today || date > lastDay) return [];
  const day = new Date(date + "T00:00:00Z");
  if (Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== date) return [];

  const knownDuration = /\((\d+) (Hour|Minutes)\)$/.exec(service || "");
  const duration = knownDuration
    ? Math.max(15, Number(knownDuration[1]) * (knownDuration[2] === "Hour" ? 60 : 1))
    : 15;
  const first = date === today ? Math.max(480, Math.ceil((minutesNow + 60) / 15) * 15) : 480;
  const times = [];
  for (let minute = first; minute <= 1440 - duration; minute += 15) {
    times.push(String(Math.floor(minute / 60)).padStart(2, "0") + ":" + String(minute % 60).padStart(2, "0"));
  }
  return times;
}

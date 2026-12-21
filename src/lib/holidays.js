// src/lib/holidays.js — US holidays (plus Rhode Island's Victory Day) shown as a small hint on calendars.
// A holiday never blocks booking: the owner decides by blocking the date (Admin → Calendar → Block time)
// or leaving it open. Dates are the actual holiday, not the "observed" weekday.

const pad = (n) => String(n).padStart(2, "0");
const key = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

/** nth (1-based) weekday (0=Sun..6=Sat) of a month; n = -1 for the last one. */
function nthWeekday(y, m, weekday, n) {
  if (n > 0) {
    const first = new Date(y, m - 1, 1).getDay();
    return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7;
  }
  const lastDay = new Date(y, m, 0).getDate();
  const last = new Date(y, m - 1, lastDay).getDay();
  return lastDay - ((last - weekday + 7) % 7);
}

const cache = new Map();

/** Map of "YYYY-MM-DD" -> holiday name for one year. */
export function holidaysForYear(y) {
  if (cache.has(y)) return cache.get(y);
  const thanksgiving = nthWeekday(y, 11, 4, 4);
  const list = [
    [key(y, 1, 1), "New Year's Day"],
    [key(y, 1, nthWeekday(y, 1, 1, 3)), "Martin Luther King Jr. Day"],
    [key(y, 2, nthWeekday(y, 2, 1, 3)), "Presidents' Day"],
    [key(y, 5, nthWeekday(y, 5, 1, -1)), "Memorial Day"],
    [key(y, 6, 19), "Juneteenth"],
    [key(y, 7, 4), "Independence Day"],
    [key(y, 8, nthWeekday(y, 8, 1, 2)), "Victory Day (RI)"],
    [key(y, 9, nthWeekday(y, 9, 1, 1)), "Labor Day"],
    [key(y, 10, nthWeekday(y, 10, 1, 2)), "Indigenous Peoples' Day"],
    [key(y, 11, 11), "Veterans Day"],
    [key(y, 11, thanksgiving), "Thanksgiving"],
    [key(y, 11, thanksgiving + 1), "Day after Thanksgiving"],
    [key(y, 12, 24), "Christmas Eve"],
    [key(y, 12, 25), "Christmas Day"],
    [key(y, 12, 31), "New Year's Eve"],
  ];
  const map = new Map(list);
  cache.set(y, map);
  return map;
}

/** Holiday name for a "YYYY-MM-DD" key or a Date (local calendar date), else null. */
export function holidayName(day) {
  if (!day) return null;
  const k = typeof day === "string" ? day.slice(0, 10) : key(day.getFullYear(), day.getMonth() + 1, day.getDate());
  return holidaysForYear(Number(k.slice(0, 4))).get(k) || null;
}

/** Date objects of every holiday in the given years (for calendar markers). */
export function holidayDates(years) {
  return years.flatMap((y) => [...holidaysForYear(y).keys()].map((k) => new Date(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8, 10)))));
}

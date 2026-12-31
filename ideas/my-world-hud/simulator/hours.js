// Reads the common part of OpenStreetMap's opening_hours format, such as
// "Mo-Fr 09:00-17:30; Sa 09:00-12:00,13:00-17:00; Su off".
// Returns the spans for one day (0 is Monday) as minutes after midnight,
// or null when no hours are listed. At most two spans.
window.hoursOn = (text, day) => {
  if (!text) return null;
  const DAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
  let spans = [];
  for (const rule of text.split(";")) {
    const [, days, rest] = rule.trim().match(/^([A-Za-z,-]+) (.*)$/);
    const covers = days.split(",").some((part) => {
      const [a, b = a] = part.split("-").map((d) => DAYS.indexOf(d));
      return a <= b ? day >= a && day <= b : day >= a || day <= b;
    });
    if (covers) spans = [...rest.matchAll(/(\d+):(\d+)-(\d+):(\d+)/g)].slice(0, 2)
      .map((m) => [m[1] * 60 + +m[2], m[3] * 60 + +m[4]]);
  }
  return spans;
};

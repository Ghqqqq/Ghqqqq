// Keep the full-year window: GitHub assigns levels relative to this calendar.
const levels = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];
const colors = ["d4dce4", "90dea5", "44c467", "279a49", "176431"];
const markers = [...colors, "56c77a", "558961"];

export function lastWeek(weeks, now) {
  const byDate = new Map();
  for (const { contributionDays } of weeks) {
    for (const { date, contributionLevel } of contributionDays) {
      if (byDate.has(date)) throw new Error(`Duplicate day: ${date}`);
      byDate.set(date, contributionLevel);
    }
  }
  return markers.map((_, i) => {
    const day = new Date(now);
    day.setUTCDate(day.getUTCDate() - 6 + i);
    const date = day.toISOString().slice(0, 10);
    const level = levels.indexOf(byDate.get(date));
    if (level < 0) throw new Error(`Missing or invalid public activity on ${date}`);
    return { date, level };
  });
}

// Use the number of active days, not the volume on a single busy day.
export function poseForWeek(week) {
  return week.filter(day => day.level > 0).length >= 4 ? "active" : "quiet";
}

export function paint(template, week) {
  if (week.length !== 7) throw new Error("Expected seven days");
  if (template.toString("ascii", 0, 6) !== "GIF89a" || !(template[10] & 128) ||
      template.readUInt16LE(6) !== 88 || template.readUInt16LE(8) !== 72 ||
      template.at(-1) !== 0x3b) throw new Error("Invalid Robin template");

  // Each square has one unique marker in the global palette. Look up all
  // positions in the original, never in the partially repainted copy.
  const palette = template.subarray(13, 13 + 3 * (2 << (template[10] & 7)));
  const result = Buffer.from(template);
  markers.forEach((marker, i) => {
    const { level } = week[i];
    if (!Number.isInteger(level) || level < 0 || level >= colors.length)
      throw new Error("Invalid contribution level");
    const offsets = [];
    for (let off = 0; off < palette.length; off += 3) {
      if (palette.toString("hex", off, off + 3) === marker) offsets.push(off);
    }
    if (offsets.length !== 1) throw new Error(`Invalid marker for square ${i}`);
    result.write(colors[level], 13 + offsets[0], 3, "hex");
  });
  return result;
}

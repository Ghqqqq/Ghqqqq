import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { lastWeek, paint } from "./calendar.mjs";

const template = await readFile(new URL("./template.gif", import.meta.url));
const dates = ["2026-12-27","2026-12-28","2026-12-29","2026-12-30",
  "2026-12-31","2027-01-01","2027-01-02","2027-01-03","2027-01-04"];
const levels = ["NONE","SECOND_QUARTILE","THIRD_QUARTILE","NONE","FOURTH_QUARTILE",
  "FIRST_QUARTILE","NONE","SECOND_QUARTILE","NONE"];
const days = dates.map((date,i) => ({date, contributionLevel:levels[i]}));
const weeks = [{contributionDays:days.slice(7)},{contributionDays:days.slice(0,7)}];
const now = new Date("2027-01-04T03:15:00+08:00");
const week = lastWeek(weeks, now);

test("seven UTC days cross a year boundary and ignore tomorrow", () => {
  assert.deepEqual(week.map(day => day.date), dates.slice(1,8));
  assert.deepEqual(week.map(day => day.level), [2,3,0,4,1,0,2]);
  assert.deepEqual(lastWeek(weeks,"2027-01-04T00:00:00Z").map(day => day.date), dates.slice(2));
});

test("missing, duplicated or unrecognized dates cannot overwrite a good image", () => {
  for (const contributionDays of [
    days.slice(2), [...days,days[1]], days.map((d,i)=>i===4 ? {...d,contributionLevel:"UNKNOWN"} : d)
  ]) assert.throws(() => lastWeek([{contributionDays}], now));
  assert.throws(() => paint(template, []));
  assert.throws(() => paint(template.subarray(0,100), week));
});

test("only the seven independent palette entries may change", () => {
  const before = Buffer.from(template);
  const first = paint(template, week);
  assert.deepEqual(template, before);
  assert.deepEqual(paint(template,week), first);
  const start = 13;
  const end = start + 3 * (2 << (template[10]&7));
  assert.deepEqual(first.subarray(0,start), template.subarray(0,start));
  assert.deepEqual(first.subarray(end), template.subarray(end));
  const altered = new Set();
  const quiet = week.map(d=>({...d,level:0}));
  const empty = paint(template, quiet);
  for (let i=0;i<7;i++) {
    const next = paint(template, quiet.map((d,j)=>i===j ? {...d,level:4} : d));
    const changed = [];
    for (let j=start;j<end;j+=3) {
      if (next.toString("hex",j,j+3)!==empty.toString("hex",j,j+3)) changed.push(j);
    }
    assert.equal(changed.length,1);
    assert.equal(next.toString("hex",changed[0],changed[0]+3),"176431");
    altered.add(changed[0]);
  }
  assert.equal(altered.size,7);
});

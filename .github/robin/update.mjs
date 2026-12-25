import { readFile, writeFile, rename } from "node:fs/promises";
import { lastWeek, paint, poseForWeek } from "./calendar.mjs";

const now = new Date();
const token = process.env.GITHUB_TOKEN;
if (!token || process.env.GITHUB_ACTIONS !== "true")
  throw new Error("Use GitHub Actions with the repository's built-in token.");

const query = `query($owner: String!, $until: DateTime!) {
  user(login: $owner) {
    contributionsCollection(to: $until) {
      contributionCalendar { weeks { contributionDays { date contributionLevel } } }
    }
  }
}`;

const response = await fetch("https://api.github.com/graphql", {
  method: "POST",
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "Ghqqqq-profile-Robin"
  },
  body: JSON.stringify({ query, variables: {
    owner: process.env.GITHUB_REPOSITORY_OWNER,
    until: now.toISOString()
  } }),
  signal: AbortSignal.timeout(25000)
});
if (!response.ok) throw new Error(`GitHub GraphQL: HTTP ${response.status}`);
const { data, errors } = await response.json();
if (errors?.length) throw new Error(errors.map(e => e.message).join("; "));
const week = lastWeek(data.user.contributionsCollection.contributionCalendar.weeks, now);
const pose = poseForWeek(week);
const template = await readFile(new URL(`./${pose}.gif`, import.meta.url));
console.log("Robin's mood:", pose);
const gif = paint(template, week);
const target = new URL("../../robin-week.gif", import.meta.url);
console.log(week.map(({date,level}) => `${date}: ${level}`).join(" | "));
if ((await readFile(target)).equals(gif)) {
  console.log("The perch already matches GitHub.");
} else {
  const tmp = new URL("robin-week.gif.tmp", target);
  await writeFile(tmp, gif);
  await rename(tmp, target);
  console.log("Updated the seven squares.");
}

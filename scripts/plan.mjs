// Checks docs/plan against SPEC.md and prints the plan: node scripts/plan.mjs
import { readdirSync, readFileSync } from "node:fs";

const TASKS = new URL("../docs/plan/tasks/", import.meta.url);
const STATUSES = ["todo", "done", "deferred"];
const isDeferred = ({ status }) => status === "deferred";
const isCheck = ({ id }) => id.startsWith("V");
const list = (value) => value.match(/[^\s,[\]]+/g) ?? [];

function readTask(file) {
  const text = readFileSync(new URL(file, TASKS), "utf8");
  const header = text.split("---\n")[1];
  const matches = header.matchAll(/^(\w+):(?:\s*(\[[^\]]*\])|[ \t]*(.*))$/gm);
  const fields = Object.fromEntries([...matches].map(([, key, array, value]) => [key, array ?? value]));
  return {
    ...fields,
    file,
    title: fields.title.replaceAll('"', ""),
    depends: list(fields.depends),
    criteria: list(fields.criteria),
    locks: list(fields.locks),
    canStartEarly: text.includes("\n## Can start early\n"),
  };
}

const tasks = readdirSync(TASKS)
  .filter((file) => file.endsWith(".md"))
  .map(readTask);
const byId = new Map(tasks.map((task) => [task.id, task]));
const spec = readFileSync(new URL("../SPEC.md", import.meta.url), "utf8");
const criteria = [...spec.matchAll(/^- \*\*([\w.]+)\*\* /gm)].map(([, id]) => id);
const errors = [];

for (const { id, file, status, pr, depends, criteria: covered } of tasks) {
  if (file !== `${id}.md`) errors.push(`${file}: id is ${id}`);
  if (!STATUSES.includes(status)) errors.push(`${id}: unknown status "${status}"`);
  if (status === "done" && !pr) errors.push(`${id}: done without a PR`);
  for (const dependency of depends) {
    if (!byId.has(dependency)) errors.push(`${id}: unknown dependency ${dependency}`);
    else if (status !== "deferred" && isDeferred(byId.get(dependency))) {
      errors.push(`${id}: depends on the deferred task ${dependency}`);
    } else if (status === "done" && byId.get(dependency).status !== "done") {
      errors.push(`${id}: done before its dependency ${dependency}`);
    }
  }
  for (const criterion of covered) {
    if (!criteria.includes(criterion)) errors.push(`${id}: unknown criterion ${criterion}`);
  }
}

if (new Set(criteria).size !== criteria.length) errors.push("SPEC.md: duplicate criterion number");

let deferredCriteria = 0;
for (const criterion of criteria) {
  const owners = tasks.filter((task) => task.criteria.includes(criterion));
  const builders = owners.filter((task) => !isCheck(task));
  if (builders.length === 0) errors.push(`${criterion}: no task builds it`);
  else if (builders.every(isDeferred)) {
    deferredCriteria += 1;
    continue;
  }
  if (!owners.some(isCheck)) errors.push(`${criterion}: no task verifies it`);
}

const waves = new Map();
let pending = tasks.filter((task) => !isDeferred(task));
while (pending.length > 0) {
  const ready = pending.filter(({ depends }) => depends.every((id) => waves.has(id) || !byId.has(id)));
  if (ready.length === 0) {
    errors.push(`Dependency cycle: ${pending.map(({ id }) => id).join(", ")}`);
    break;
  }
  const wave = Math.max(0, ...waves.values()) + 1;
  for (const { id } of ready) waves.set(id, wave);
  pending = pending.filter(({ id }) => !waves.has(id));
}

for (const wave of new Set(waves.values())) {
  console.log(`\nWave ${wave}`);
  for (const task of tasks.filter(({ id }) => waves.get(id) === wave)) {
    const isReady = task.status === "todo" && task.depends.every((id) => byId.get(id)?.status === "done");
    const mark = task.status === "done" ? "✓" : isReady ? "→" : task.canStartEarly ? "~" : " ";
    const after = task.depends.length > 0 ? `, after ${task.depends.join(" ")}` : "";
    console.log(`${mark} ${task.id} ${task.title} [${task.locks.join(" ")}]${after}`);
  }
}

const done = tasks.filter(({ status }) => status === "done").length;
const deferred = tasks.filter(isDeferred);
console.log(`\nDeferred: ${deferred.map(({ id }) => id).join(" ")}, see docs/plan/deferred.md`);
console.log(`${criteria.length} criteria, ${deferredCriteria} of them deferred.`);
console.log(
  `${tasks.length} tasks, ${done} done, ${deferred.length} deferred. → is ready to start, ~ can start with a part.`,
);

if (errors.length > 0) {
  console.error(`\n${errors.join("\n")}`);
  process.exit(1);
}

/**
 * Lightweight end-to-end smoke test for a running Personal Notepad server.
 *
 * Usage: BASE_URL=http://localhost:3000 node scripts/smoke.mjs
 *
 * The app is intentionally single-user and has no login. The suite exercises
 * the main pages and APIs, creates temporary content, then deletes it again.
 */
const base = (process.env.BASE_URL || "http://localhost:3000").replace(/\/+$/, "");
let passed = 0;
let failed = 0;

function check(label, condition, detail = "") {
  if (condition) {
    passed += 1;
    console.log(`  ok  ${label}`);
  } else {
    failed += 1;
    console.error(`FAIL  ${label}${detail ? ` — ${detail}` : ""}`);
  }
}

async function request(path, init = {}) {
  const response = await fetch(`${base}${path}`, {
    redirect: "manual",
    ...init,
    headers: {
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...(init.headers || {}),
    },
  });
  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  return { response, body, status: response.status };
}

const mutation = (method, payload) => ({
  method,
  body: JSON.stringify(payload),
  headers: { Origin: base },
});

async function main() {
  console.log(`Smoke testing ${base}\n`);

  console.log("Pages and routes");
  const root = await request("/");
  const rootLocation = root.response.headers.get("location") || "";
  check("root redirects to dashboard", root.status === 307 && rootLocation.includes("/dashboard"), rootLocation);
  const dashboard = await request("/dashboard");
  check("dashboard opens without login", dashboard.status === 200, String(dashboard.status));
  check("dashboard does not redirect to login", !dashboard.response.headers.get("location"));
  const login = await request("/login");
  check("login page is gone", login.status === 404, String(login.status));
  registerCheck("register page is gone", await request("/register"));
  const ai = await request("/api/ai");
  check("AI endpoint is gone", ai.status === 404, String(ai.status));

  console.log("\nSettings");
  const settingsBefore = await request("/api/settings");
  check("settings load", settingsBefore.status === 200, String(settingsBefore.status));
  check("single local profile", Boolean(settingsBefore.body?.user?.id), JSON.stringify(settingsBefore.body?.user));
  const originalName = settingsBefore.body?.user?.name || "Friend";
  const renamed = await request("/api/settings", mutation("PATCH", { name: "Smoke Test" }));
  check("profile name saves", renamed.status === 200 && renamed.body.user.name === "Smoke Test", JSON.stringify(renamed.body));
  await request("/api/settings", mutation("PATCH", { name: originalName }));

  console.log("\nNotes");
  const note = await request("/api/notes", mutation("POST", {
    title: "Smoke note",
    contentHtml: "<p>Smoke content</p>",
    category: "Test",
    tags: ["smoke"],
    pinned: false,
    favorite: false,
    archived: false,
  }));
  check("note created", note.status === 201 && Boolean(note.body?.note?.id), JSON.stringify(note.body));
  const noteId = note.body?.note?.id;
  if (noteId) {
    const noteList = await request("/api/notes");
    check("note appears in list", noteList.body?.notes?.some((item) => item.id === noteId));
    const search = await request("/api/search?q=Smoke%20note");
    check("global search finds note", search.body?.results?.some((item) => item.id === noteId));
    const updated = await request(`/api/notes/${noteId}`, mutation("PATCH", { title: "Smoke note updated" }));
    check("note updates", updated.body?.note?.title === "Smoke note updated");
  }

  console.log("\nTasks, goals, journal, ideas, events");
  const task = await request("/api/tasks", mutation("POST", {
    title: "Smoke task",
    description: "",
    priority: "medium",
    category: "Test",
    completed: false,
  }));
  check("task created", task.status === 201 && Boolean(task.body?.task?.id), JSON.stringify(task.body));

  const goal = await request("/api/goals", mutation("POST", {
    title: "Smoke goal",
    description: "",
    status: "active",
    progress: 0,
    category: "Test",
    favorite: false,
    milestones: ["First step"],
  }));
  check("goal created", goal.status === 201 && Boolean(goal.body?.goal?.id), JSON.stringify(goal.body));

  const today = new Date().toISOString().slice(0, 10);
  const journal = await request("/api/journal", mutation("POST", {
    entryDate: today,
    title: "Smoke journal",
    contentHtml: "<p>Today was fine.</p>",
    mood: "calm",
  }));
  check("journal saved", journal.status === 201 && Boolean(journal.body?.entry?.id), JSON.stringify(journal.body));

  const idea = await request("/api/ideas", mutation("POST", {
    title: "Smoke idea",
    content: "A small idea.",
    category: "Test",
    tags: ["smoke"],
    favorite: false,
  }));
  check("idea created", idea.status === 201 && Boolean(idea.body?.idea?.id), JSON.stringify(idea.body));

  const startsAt = new Date(Date.now() + 3600_000).toISOString();
  const endsAt = new Date(Date.now() + 7200_000).toISOString();
  const event = await request("/api/events", mutation("POST", {
    title: "Smoke event",
    description: "",
    startsAt,
    endsAt,
    allDay: false,
    color: "gold",
  }));
  check("event created", event.status === 201 && Boolean(event.body?.event?.id), JSON.stringify(event.body));

  console.log("\nDashboard, notifications and export");
  const dash = await request("/api/dashboard");
  check("dashboard data loads", dash.status === 200 && Boolean(dash.body?.dashboard?.stats), JSON.stringify(dash.body).slice(0, 200));
  const notices = await request("/api/notifications");
  check("notifications load", notices.status === 200 && Array.isArray(notices.body?.notifications), JSON.stringify(notices.body).slice(0, 200));
  const backup = await fetch(`${base}/api/export`);
  const backupText = await backup.text();
  check("export produces JSON", backup.status === 200 && backupText.includes('"notes"'));

  console.log("\nVault");
  const statusBefore = await request("/api/vault/status");
  check("vault status loads", statusBefore.status === 200 && typeof statusBefore.body?.status?.configured === "boolean");
  const createdVault = !statusBefore.body?.status?.configured;
  let entry = { body: { entry: { id: null } } };
  if (!createdVault) {
    console.log("  skip  vault mutation tests (an existing vault is configured)");
  } else {
    const setup = await request("/api/vault/setup", mutation("POST", { masterPassword: "Smoke-Master-2026!" }));
    check("vault setup works without an account password", setup.status === 201, JSON.stringify(setup.body));
    entry = await request("/api/vault/entries", mutation("POST", {
      title: "Smoke login",
      username: "smoke",
      password: "temporary-secret",
      url: "",
      notes: "",
      category: "Test",
      favorite: false,
    }));
    check("vault entry created", entry.status === 201 && Boolean(entry.body?.entry?.id), JSON.stringify(entry.body));
    if (entry.body?.entry?.id) {
      const secret = await request(`/api/vault/entries/${entry.body.entry.id}/secret`);
      check("vault secret reveals while unlocked", secret.status === 200 && secret.body?.password === "temporary-secret", JSON.stringify(secret.body));
    }
    const locked = await request("/api/vault/lock", mutation("POST", {}));
    check("vault locks", locked.status === 200 && locked.body.status.unlocked === false);
    const unlock = await request("/api/vault/unlock", mutation("POST", { masterPassword: "Smoke-Master-2026!" }));
    check("vault unlocks with master password only", unlock.status === 200 && unlock.body.status.unlocked === true, JSON.stringify(unlock.body));
  }

  console.log("\nCleanup");
  for (const [label, url, method] of [
    ["note", noteId && `/api/notes/${noteId}`, "DELETE"],
    ["task", task.body?.task?.id && `/api/tasks/${task.body.task.id}`, "DELETE"],
    ["goal", goal.body?.goal?.id && `/api/goals/${goal.body.goal.id}`, "DELETE"],
    ["journal", journal.body?.entry?.id && `/api/journal/${journal.body.entry.id}`, "DELETE"],
    ["idea", idea.body?.idea?.id && `/api/ideas/${idea.body.idea.id}`, "DELETE"],
    ["event", event.body?.event?.id && `/api/events/${event.body.event.id}`, "DELETE"],
    ["vault entry", entry.body?.entry?.id && `/api/vault/entries/${entry.body.entry.id}`, "DELETE"],
  ]) {
    if (!url) continue;
    const result = await request(url, { method, headers: { Origin: base } });
    check(`${label} cleaned up`, result.status === 200, String(result.status));
  }
  if (createdVault) {
    const reset = await request("/api/vault/reset", mutation("POST", { confirm: true }));
    check("vault reset works without an account password", reset.status === 200, JSON.stringify(reset.body));
  }

  console.log(`\n${passed} passed, ${failed} failed`);
  process.exit(failed === 0 ? 0 : 1);
}

function registerCheck(label, result) {
  check(label, result.status === 404, String(result.status));
}

main().catch((error) => {
  console.error("Smoke test crashed:", error);
  process.exit(1);
});

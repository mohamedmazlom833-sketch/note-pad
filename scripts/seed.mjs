/**
 * Seeds the single local workspace with realistic starter content.
 * There are no accounts, emails or passwords — the app has one local profile.
 *
 * Usage:
 *   npm run seed
 *
 * Environment:
 *   DATA_DIR  Where notepad.db lives (same value the app uses).
 *   SEED_FORCE=true  Clears existing content first, then seeds again.
 *
 * The script refuses to run in production unless ALLOW_DEMO_DATA=true.
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { SCHEMA } from "../src/lib/schema.ts";

function loadEnvFile(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match || match[1] in process.env) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    process.env[match[1]] = value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_DATA !== "true") {
  console.error(
    "Refusing to seed demo data in production. Set ALLOW_DEMO_DATA=true only if you are certain.",
  );
  process.exit(1);
}

const force = process.env.SEED_FORCE === "true";
const locale = process.env.SEED_LOCALE === "ar" ? "ar" : "en";

const dataDir = process.env.DATA_DIR
  ? path.resolve(process.cwd(), process.env.DATA_DIR)
  : path.join(process.cwd(), "data");
fs.mkdirSync(path.join(dataDir, "uploads"), { recursive: true });

const dbPath = path.join(dataDir, "notepad.db");
const db = new DatabaseSync(dbPath);
db.exec(SCHEMA);

let existing = db.prepare("SELECT id, name, locale FROM users ORDER BY created_at ASC LIMIT 1").get();
if (existing && !force) {
  const count = db.prepare("SELECT COUNT(*) AS count FROM notes").get().count;
  if (count > 0) {
    console.log("The workspace already has content. Nothing was changed.");
    console.log("Set SEED_FORCE=true to clear it and add starter content again.");
    db.close();
    process.exit(0);
  }
}

const now = new Date();
const nowIso = now.toISOString();
const id = () => crypto.randomUUID();
const minutesAgo = (minutes) => new Date(Date.now() - minutes * 60_000).toISOString();

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date, days) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function atLocal(date, hours, minutes = 0) {
  const next = new Date(date);
  next.setHours(hours, minutes, 0, 0);
  return next.toISOString();
}

const todayKey = dateKey(now);
const yesterdayKey = dateKey(addDays(now, -1));

const insertNote = db.prepare(
  `INSERT INTO notes
   (id, user_id, title, content_html, category, tags, pinned, favorite, archived, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertGoal = db.prepare(
  `INSERT INTO goals
   (id, user_id, title, description, deadline, progress, status, category, favorite, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertMilestone = db.prepare(
  `INSERT INTO goal_milestones
   (id, user_id, goal_id, title, completed, sort_order, created_at)
   VALUES (?, ?, ?, ?, ?, ?, ?)`,
);
const insertTask = db.prepare(
  `INSERT INTO tasks
   (id, user_id, title, description, priority, due_date, completed, completed_at, category, goal_id, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertIdea = db.prepare(
  `INSERT INTO ideas
   (id, user_id, title, content, category, tags, favorite, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertEvent = db.prepare(
  `INSERT INTO events
   (id, user_id, title, description, starts_at, ends_at, all_day, color, reminder_minutes, task_id, goal_id, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
);
const insertJournal = db.prepare(
  `INSERT INTO journal_entries
   (id, user_id, entry_date, title, content_html, mood, created_at, updated_at)
   VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
);

let counts = { notes: 0, tasks: 0, goals: 0, milestones: 0, ideas: 0, events: 0, journal: 0 };

let userId;

try {
  db.exec("BEGIN IMMEDIATE");

  if (force && existing) {
    db.prepare("DELETE FROM users WHERE id = ?").run(existing.id);
    existing = undefined;
  }

  if (existing) {
    userId = existing.id;
  } else {
    userId = id();
    db.prepare(
      `INSERT INTO users (id, name, email, password_hash, locale, created_at, updated_at)
       VALUES (?, ?, '', '', ?, ?, ?)`,
    ).run(userId, "Friend", locale, nowIso, nowIso);
  }

  db.prepare(
    `INSERT INTO user_settings
     (user_id, locale, notifications_enabled, browser_notifications, reminder_minutes, week_starts_on, created_at, updated_at)
     VALUES (?, ?, 1, 0, 15, 1, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET locale = excluded.locale, updated_at = excluded.updated_at`,
  ).run(userId, locale, nowIso, nowIso);

  const notes = [
    {
      title: "The quiet art of a good morning",
      category: "Rituals",
      tags: ["morning", "mindfulness", "routines"],
      pinned: 1,
      favorite: 1,
      archived: 0,
      html:
        "<p>The first hour of the day sets the temperature for everything that follows. No phone, warm light, a pot of tea, and twenty quiet minutes with a notebook.</p><blockquote>Attention is the rarest form of generosity.</blockquote><h3>A small ritual</h3><ul><li>Open the curtains before checking any screen.</li><li>Write three unpolished lines about how you feel.</li><li>Choose one thing that would make today feel complete.</li></ul><p>It does not need to be perfect. It only needs to be yours.</p>",
      offset: 18,
    },
    {
      title: "Q3 product roadmap",
      category: "Work",
      tags: ["product", "planning", "q3"],
      pinned: 0,
      favorite: 0,
      archived: 0,
      html:
        "<h3>North star</h3><p>Make the first ten minutes of every new user’s experience feel effortless and personal.</p><h3>Now / Next / Later</h3><ul><li><strong>Now:</strong> onboarding audit and pricing clarity.</li><li><strong>Next:</strong> saved views, bulk actions, smarter search.</li><li><strong>Later:</strong> team workspaces and shared collections.</li></ul><p><em>Decision:</em> delay the mobile redesign until the activation metrics settle.</p>",
      offset: 240,
    },
    {
      title: "أفكار لرحلة إلى الباحة",
      category: "السفر",
      tags: ["السفر", "الطبيعة", "عطلة"],
      pinned: 0,
      favorite: 1,
      archived: 0,
      html:
        "<p>فكرة لرحلة قصيرة في نهاية الأسبوع إلى الباحة، بعيداً عن ضجيج المدينة.</p><ul><li>زيارة قرية ذي عين في الصباح الباكر.</li><li>جولة قصيرة على مزارع الرمان والبن.</li><li>اصطحاب دفتر صغير لرسم التفاصيل وتدوين الملاحظات.</li></ul><p>الهدف ليس إنجاز قائمة، بل أن نعود ونحن أهدأ.</p>",
      offset: 4320,
    },
  ];

  for (const note of notes) {
    insertNote.run(
      id(),
      userId,
      note.title,
      note.html,
      note.category,
      JSON.stringify(note.tags),
      note.pinned,
      note.favorite,
      note.archived,
      minutesAgo(note.offset + 120),
      minutesAgo(note.offset),
    );
    counts.notes += 1;
  }

  const goalOneId = id();
  const goalTwoId = id();
  const goals = [
    {
      goalId: goalOneId,
      title: "Launch my personal website",
      description:
        "A calm, considered home for writing and selected projects. No noise, no unnecessary pages.",
      deadline: dateKey(addDays(now, 60)),
      category: "Work",
      favorite: 1,
      offset: 900,
      milestones: [
        ["Finalise the brand direction", 1],
        ["Write the homepage copy", 1],
        ["Build the case study pages", 0],
        ["Set up privacy-friendly analytics", 0],
        ["Publish and announce", 0],
      ],
    },
    {
      goalId: goalTwoId,
      title: "Read 12 books this year",
      description: "A slower reading practice: one book a month, a few honest notes after each one.",
      deadline: `${now.getFullYear()}-12-31`,
      category: "Personal",
      favorite: 0,
      offset: 1500,
      milestones: [
        ["Finish the current book", 1],
        ["Choose the next three titles", 0],
        ["Write a reflection each month", 0],
      ],
    },
  ];

  for (const goal of goals) {
    const completed = goal.milestones.filter(([, done]) => done === 1).length;
    const progress = Math.round((completed / goal.milestones.length) * 100);
    insertGoal.run(
      goal.goalId,
      userId,
      goal.title,
      goal.description,
      goal.deadline,
      progress,
      "active",
      goal.category,
      goal.favorite,
      minutesAgo(goal.offset + 120),
      minutesAgo(goal.offset),
    );
    goal.milestones.forEach(([title, done], index) => {
      insertMilestone.run(
        id(),
        userId,
        goal.goalId,
        title,
        done,
        index,
        minutesAgo(goal.offset + 60 - index),
      );
      counts.milestones += 1;
    });
    counts.goals += 1;
  }

  const tasks = [
    {
      title: "Prepare the quarterly presentation",
      description: "Keep it to eight slides. Lead with the customer insight, not the numbers.",
      priority: "high",
      dueDate: todayKey,
      completed: 0,
      category: "Work",
      goalId: null,
    },
    {
      title: "Send invoice to Northwind",
      description: "Include the extra research hours and confirm the payment terms.",
      priority: "high",
      dueDate: dateKey(addDays(now, -2)),
      completed: 0,
      category: "Work",
      goalId: null,
    },
    {
      title: "Review website wireframes",
      description: "Focus on the reading flow and the project index.",
      priority: "medium",
      dueDate: dateKey(addDays(now, 3)),
      completed: 0,
      category: "Work",
      goalId: goalOneId,
    },
    {
      title: "Read 20 pages",
      description: "Continue the essay collection. One pencil note per section.",
      priority: "low",
      dueDate: todayKey,
      completed: 0,
      category: "Personal",
      goalId: goalTwoId,
    },
    {
      title: "Morning walk",
      description: "Thirty minutes along the river before opening email.",
      priority: "low",
      dueDate: todayKey,
      completed: 1,
      category: "Wellness",
      goalId: null,
    },
    {
      title: "Book dentist appointment",
      description: "",
      priority: "medium",
      dueDate: dateKey(addDays(now, 1)),
      completed: 0,
      category: "Personal",
      goalId: null,
    },
  ];

  const taskIds = [];
  tasks.forEach((task, index) => {
    const taskId = id();
    taskIds.push(taskId);
    insertTask.run(
      taskId,
      userId,
      task.title,
      task.description,
      task.priority,
      task.dueDate,
      task.completed,
      task.completed ? minutesAgo(45) : null,
      task.category,
      task.goalId,
      minutesAgo(600 + index * 30),
      minutesAgo(index * 25),
    );
    counts.tasks += 1;
  });

  const ideas = [
    {
      title: "A reading nook by the window",
      content:
        "A narrow cedar shelf under the east window, one deep armchair, a brass reading lamp and a small side table. Keep only current books here — the rest live in the study.",
      category: "Home",
      tags: ["interiors", "reading", "slow-living"],
      favorite: 1,
    },
    {
      title: "Newsletter: Letters from the desk",
      content:
        "A monthly letter with three sections: one finished thing, one unfinished thought, one small recommendation. Written like an email to a friend, not a brand.",
      category: "Writing",
      tags: ["writing", "newsletter"],
      favorite: 0,
    },
    {
      title: "Arabic calligraphy practice deck",
      content:
        "Thirty-two cards, each pairing one letterform with its isolated, initial, medial and final shapes. Add a short note on rhythm and a QR code to a reference recording.",
      category: "Learning",
      tags: ["arabic", "design", "learning"],
      favorite: 0,
    },
  ];

  ideas.forEach((idea, index) => {
    insertIdea.run(
      id(),
      userId,
      idea.title,
      idea.content,
      idea.category,
      JSON.stringify(idea.tags),
      idea.favorite,
      minutesAgo(2000 + index * 60),
      minutesAgo(500 + index * 40),
    );
    counts.ideas += 1;
  });

  const tomorrow = addDays(now, 1);
  const inTwoDays = addDays(now, 2);
  const inFiveDays = addDays(now, 5);
  const events = [
    {
      title: "Website design review",
      description: "Walk through the homepage directions with the type and spacing annotated.",
      startsAt: atLocal(tomorrow, 15, 0),
      endsAt: atLocal(tomorrow, 16, 0),
      allDay: 0,
      color: "gold",
      reminderMinutes: 30,
      taskId: taskIds[2],
      goalId: goalOneId,
    },
    {
      title: "Dinner with Lina",
      description: "Try the small Levantine place on the corner. No laptops.",
      startsAt: atLocal(inTwoDays, 19, 30),
      endsAt: atLocal(inTwoDays, 21, 30),
      allDay: 0,
      color: "emerald",
      reminderMinutes: 60,
      taskId: null,
      goalId: null,
    },
    {
      title: "Deep work: homepage copy",
      description: "One draft, no edits. Close every other tab.",
      startsAt: atLocal(inTwoDays, 9, 0),
      endsAt: atLocal(inTwoDays, 11, 30),
      allDay: 0,
      color: "sapphire",
      reminderMinutes: 15,
      taskId: null,
      goalId: goalOneId,
    },
    {
      title: "Quarterly planning",
      description: "A quiet morning with the notebook, the calendar and a pot of coffee.",
      startsAt: atLocal(inFiveDays, 0, 0),
      endsAt: atLocal(inFiveDays, 23, 59),
      allDay: 1,
      color: "ivory",
      reminderMinutes: 1440,
      taskId: null,
      goalId: null,
    },
  ];

  events.forEach((event, index) => {
    insertEvent.run(
      id(),
      userId,
      event.title,
      event.description,
      event.startsAt,
      event.endsAt,
      event.allDay,
      event.color,
      event.reminderMinutes,
      event.taskId,
      event.goalId,
      minutesAgo(300 + index * 45),
      minutesAgo(300 + index * 45),
    );
    counts.events += 1;
  });

  const journal = [
    {
      date: todayKey,
      title: "Small steps, clear mind",
      mood: "calm",
      html:
        "<p>Today felt spacious. I worked on the homepage copy for an hour without checking the time, then walked to the market for oranges.</p><p>One thing I want to remember: the work gets lighter when the first step is small enough to be obvious.</p>",
    },
    {
      date: yesterdayKey,
      title: "A slower Sunday",
      mood: "grateful",
      html:
        "<p>Long breakfast, old records, and the window open just enough to hear the street. I did not finish everything on the list, and that is alright.</p>",
    },
  ];

  journal.forEach((entry, index) => {
    insertJournal.run(
      id(),
      userId,
      entry.date,
      entry.title,
      entry.html,
      entry.mood,
      minutesAgo(120 + index * 1440),
      minutesAgo(60 + index * 1440),
    );
    counts.journal += 1;
  });

  db.exec("COMMIT");
} catch (error) {
  try {
    db.exec("ROLLBACK");
  } catch {
    // The transaction may already have rolled back.
  }
  db.close();
  console.error("Seeding failed:", error);
  process.exit(1);
}

db.close();

console.log("");
console.log("Starter workspace ready.");
console.log(`  Database : ${dbPath}`);
console.log(
  `  Content  : ${counts.notes} notes, ${counts.tasks} tasks, ${counts.goals} goals, ` +
    `${counts.ideas} ideas, ${counts.events} events, ${counts.journal} journal entries`,
);
console.log("");
console.log("Start the app with: npm run dev");
console.log("There is no sign-in — the app opens straight into this workspace.");
console.log("The password vault is intentionally empty — set it up from the Vault page.");

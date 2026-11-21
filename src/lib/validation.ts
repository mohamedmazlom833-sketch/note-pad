import { z } from "zod";
import { isValidDateKey } from "./utils";

export const idSchema = z.string().uuid();

export const nameSchema = z.string().trim().min(1).max(80);

const dateKeySchema = z
  .string()
  .refine(isValidDateKey, { message: "Expected a valid YYYY-MM-DD date" });

const optionalDateKeySchema = dateKeySchema.nullable().optional();

const titleSchema = z.string().trim().min(1).max(200);
const categorySchema = z.string().trim().max(60).default("");
const tagsSchema = z.array(z.string().trim().max(30)).max(25).default([]);
const richHtmlSchema = z.string().max(500_000).default("");

export const noteCreateSchema = z.object({
  title: titleSchema,
  contentHtml: richHtmlSchema,
  category: categorySchema,
  tags: tagsSchema,
  pinned: z.boolean().default(false),
  favorite: z.boolean().default(false),
  archived: z.boolean().default(false),
});

export const noteUpdateSchema = noteCreateSchema.partial();

export const taskCreateSchema = z.object({
  title: titleSchema,
  description: z.string().trim().max(10_000).default(""),
  priority: z.enum(["low", "medium", "high"]).default("medium"),
  dueDate: optionalDateKeySchema,
  completed: z.boolean().default(false),
  category: categorySchema,
  goalId: idSchema.nullable().optional(),
});

export const taskUpdateSchema = taskCreateSchema.partial();

export const goalCreateSchema = z.object({
  title: titleSchema,
  description: z.string().trim().max(10_000).default(""),
  deadline: optionalDateKeySchema,
  progress: z.number().int().min(0).max(100).default(0),
  status: z.enum(["active", "paused", "completed"]).default("active"),
  category: categorySchema,
  favorite: z.boolean().default(false),
  milestones: z.array(z.string().trim().min(1).max(200)).max(50).default([]),
});

export const goalUpdateSchema = goalCreateSchema.omit({ milestones: true }).partial();

export const milestoneCreateSchema = z.object({
  title: z.string().trim().min(1).max(200),
});

export const milestoneUpdateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  completed: z.boolean().optional(),
});

export const journalUpsertSchema = z.object({
  entryDate: dateKeySchema,
  title: z.string().trim().max(200).default(""),
  contentHtml: richHtmlSchema,
  mood: z
    .enum(["joyful", "grateful", "calm", "neutral", "low", "stressed"])
    .nullable()
    .optional(),
});

export const ideaCreateSchema = z.object({
  title: titleSchema,
  content: z.string().trim().max(20_000).default(""),
  category: categorySchema,
  tags: tagsSchema,
  favorite: z.boolean().default(false),
});

export const ideaUpdateSchema = ideaCreateSchema.partial();

const eventBaseSchema = z.object({
  title: titleSchema,
  description: z.string().trim().max(10_000).default(""),
  startsAt: z.string().datetime(),
  endsAt: z.string().datetime(),
  allDay: z.boolean().default(false),
  color: z.enum(["gold", "emerald", "ruby", "sapphire", "ivory"]).default("gold"),
  reminderMinutes: z.number().int().min(0).max(10080).nullable().optional(),
  taskId: idSchema.nullable().optional(),
  goalId: idSchema.nullable().optional(),
});

export const eventCreateSchema = eventBaseSchema.refine(
  (value) => new Date(value.endsAt).getTime() >= new Date(value.startsAt).getTime(),
  {
    message: "End time must be after the start time",
    path: ["endsAt"],
  },
);

export const eventUpdateSchema = eventBaseSchema.partial();

export const settingsUpdateSchema = z
  .object({
    name: nameSchema.optional(),
    locale: z.enum(["en", "ar"]).optional(),
    notificationsEnabled: z.boolean().optional(),
    browserNotifications: z.boolean().optional(),
    reminderMinutes: z.number().int().min(0).max(10080).optional(),
    weekStartsOn: z.number().int().min(0).max(6).optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "No settings provided",
  });

export const vaultSetupSchema = z.object({
  masterPassword: z.string().min(10).max(128),
});

export const vaultUnlockSchema = z.object({
  masterPassword: z.string().min(1).max(128),
});

export const vaultResetSchema = z.object({
  confirm: z.literal(true),
});

export const vaultEntryCreateSchema = z.object({
  title: titleSchema,
  username: z.string().trim().max(320).default(""),
  password: z.string().min(1).max(2000),
  url: z.string().trim().max(2000).default(""),
  notes: z.string().max(20_000).default(""),
  category: categorySchema,
  favorite: z.boolean().default(false),
});

export const vaultEntryUpdateSchema = z.object({
  title: titleSchema.optional(),
  username: z.string().trim().max(320).optional(),
  password: z.string().min(1).max(2000).optional(),
  url: z.string().trim().max(2000).optional(),
  notes: z.string().max(20_000).optional(),
  category: categorySchema.optional(),
  favorite: z.boolean().optional(),
});

export const promoteIdeaSchema = z.object({
  target: z.enum(["note", "task"]),
});

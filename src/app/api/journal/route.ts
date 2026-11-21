import { NextRequest } from "next/server";
import { handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { listJournalEntries, journalStreak, upsertJournal } from "@/lib/data/journal";
import { sanitizeRichHtml } from "@/lib/sanitize";
import { journalUpsertSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    return json({ entries: listJournalEntries(user.id), streak: journalStreak(user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const input = await readJson(request, journalUpsertSchema);
    const entry = upsertJournal(user.id, {
      entryDate: input.entryDate,
      title: input.title,
      contentHtml: sanitizeRichHtml(input.contentHtml),
      mood: input.mood ?? null,
    });
    return json({ entry, streak: journalStreak(user.id) }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

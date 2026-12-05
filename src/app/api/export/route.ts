import fs from "node:fs";
import { NextRequest } from "next/server";
import { handleApiError, requireApiUser } from "@/lib/api";
import { listNotes } from "@/lib/data/notes";
import { listTasks } from "@/lib/data/tasks";
import { listGoals } from "@/lib/data/goals";
import { listJournalEntries } from "@/lib/data/journal";
import { listIdeas } from "@/lib/data/ideas";
import { listEvents } from "@/lib/data/events";
import { getSettings } from "@/lib/data/settings";
import { getAttachmentFile } from "@/lib/data/attachments";
import { dateKey } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    const notes = listNotes(user.id).map((note) => ({
      ...note,
      attachments: note.attachments.map((attachment) => {
        const file = getAttachmentFile(user.id, attachment.id);
        let dataBase64: string | null = null;
        if (file) {
          try {
            dataBase64 = fs.readFileSync(file.absolutePath).toString("base64");
          } catch {
            dataBase64 = null;
          }
        }
        return { ...attachment, dataBase64 };
      }),
    }));

    const backup = {
      app: "personal-notepad",
      version: 1,
      exportedAt: new Date().toISOString(),
      note: "Vault secrets are intentionally excluded from portable exports. Back up the whole data folder to keep encrypted vault entries and images together.",
      user: { name: user.name, email: user.email, locale: user.locale },
      notes,
      tasks: listTasks(user.id),
      journal: listJournalEntries(user.id),
      goals: listGoals(user.id),
      ideas: listIdeas(user.id),
      events: listEvents(user.id),
      settings: getSettings(user.id),
    };

    const filename = `personal-notepad-backup-${dateKey()}.json`;
    return new Response(JSON.stringify(backup, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}

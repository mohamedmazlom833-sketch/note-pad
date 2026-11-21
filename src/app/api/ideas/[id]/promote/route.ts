import { NextRequest } from "next/server";
import { handleApiError, json, notFound, readJson, requireApiUser } from "@/lib/api";
import { getIdea } from "@/lib/data/ideas";
import { createTask } from "@/lib/data/tasks";
import { createNote } from "@/lib/data/notes";
import { sanitizeRichHtml } from "@/lib/sanitize";
import { idSchema, promoteIdeaSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

function plainTextToHtml(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => {
      const escaped = paragraph
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/\n/g, "<br>");
      return `<p>${escaped}</p>`;
    })
    .join("");
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const { id } = await context.params;
    const parsed = idSchema.safeParse(id);
    if (!parsed.success) notFound("Idea");
    const idea = getIdea(user.id, parsed.data);
    if (!idea) notFound("Idea");
    const input = await readJson(request, promoteIdeaSchema);

    if (input.target === "task") {
      const task = createTask(user.id, {
        title: idea.title.slice(0, 200),
        description: idea.content.slice(0, 10_000),
        priority: "medium",
        dueDate: null,
        completed: false,
        category: idea.category,
        goalId: null,
      });
      return json({ target: "task", task }, 201);
    }

    const note = createNote(user.id, {
      title: idea.title.slice(0, 200),
      contentHtml: sanitizeRichHtml(plainTextToHtml(idea.content)),
      category: idea.category,
      tags: idea.tags,
      pinned: false,
      favorite: idea.favorite,
      archived: false,
    });
    return json({ target: "note", note }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

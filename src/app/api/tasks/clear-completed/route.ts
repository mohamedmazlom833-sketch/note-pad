import { NextRequest } from "next/server";
import { handleApiError, json, requireApiUser } from "@/lib/api";
import { clearCompletedTasks } from "@/lib/data/tasks";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const removed = clearCompletedTasks(user.id);
    return json({ ok: true, removed });
  } catch (error) {
    return handleApiError(error);
  }
}

import { NextRequest } from "next/server";
import { ApiError, handleApiError, json, notFound, readJson, requireApiUser } from "@/lib/api";
import { deleteTask, getTask, updateTask } from "@/lib/data/tasks";
import { goalBelongsToUser } from "@/lib/data/goals";
import { idSchema, taskUpdateSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

async function parseId(context: RouteContext): Promise<string> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound("Task");
  return parsed.data;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    const input = await readJson(request, taskUpdateSchema);
    if (input.goalId && !goalBelongsToUser(user.id, input.goalId)) {
      throw new ApiError(422, "invalid_goal", "The selected goal does not exist.");
    }
    const task = updateTask(user.id, id, input);
    if (!task) notFound("Task");
    return json({ task });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    if (!getTask(user.id, id)) notFound("Task");
    deleteTask(user.id, id);
    return json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

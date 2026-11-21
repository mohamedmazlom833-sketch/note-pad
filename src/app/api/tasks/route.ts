import { NextRequest } from "next/server";
import { ApiError, handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { createTask, getTaskCategories, listTasks } from "@/lib/data/tasks";
import { goalBelongsToUser } from "@/lib/data/goals";
import { taskCreateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    return json({ tasks: listTasks(user.id), categories: getTaskCategories(user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const input = await readJson(request, taskCreateSchema);
    if (input.goalId && !goalBelongsToUser(user.id, input.goalId)) {
      throw new ApiError(422, "invalid_goal", "The selected goal does not exist.");
    }
    const task = createTask(user.id, {
      title: input.title,
      description: input.description,
      priority: input.priority,
      dueDate: input.dueDate ?? null,
      completed: input.completed,
      category: input.category,
      goalId: input.goalId ?? null,
    });
    return json({ task }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

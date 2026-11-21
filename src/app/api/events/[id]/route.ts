import { NextRequest } from "next/server";
import { ApiError, handleApiError, json, notFound, readJson, requireApiUser } from "@/lib/api";
import { deleteEvent, getEvent, updateEvent } from "@/lib/data/events";
import { eventUpdateSchema, idSchema } from "@/lib/validation";

type RouteContext = { params: Promise<{ id: string }> };

async function parseId(context: RouteContext): Promise<string> {
  const { id } = await context.params;
  const parsed = idSchema.safeParse(id);
  if (!parsed.success) notFound("Event");
  return parsed.data;
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    const existing = getEvent(user.id, id);
    if (!existing) notFound("Event");
    const input = await readJson(request, eventUpdateSchema);

    const startsAt = input.startsAt ?? existing.startsAt;
    const endsAt = input.endsAt ?? existing.endsAt;
    if (new Date(endsAt).getTime() < new Date(startsAt).getTime()) {
      throw new ApiError(422, "invalid_time_range", "End time must be after the start time.");
    }

    const event = await updateEvent(user.id, id, {
      ...input,
      ...(input.reminderMinutes !== undefined
        ? { reminderMinutes: input.reminderMinutes ?? null }
        : {}),
      ...(input.taskId !== undefined ? { taskId: input.taskId ?? null } : {}),
      ...(input.goalId !== undefined ? { goalId: input.goalId ?? null } : {}),
    });
    if (!event) notFound("Event");
    return json({ event });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const id = await parseId(context);
    if (!getEvent(user.id, id)) notFound("Event");
    deleteEvent(user.id, id);
    return json({ ok: true });
  } catch (error) {
    return handleApiError(error);
  }
}

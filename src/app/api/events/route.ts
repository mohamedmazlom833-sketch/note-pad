import { NextRequest } from "next/server";
import { ApiError, handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { createEvent, listEvents } from "@/lib/data/events";
import { eventCreateSchema } from "@/lib/validation";

function parseBoundary(value: string | null, label: string, endOfDay = false): Date | null {
  if (!value) return null;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value)
    ? new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00"}`)
    : new Date(value);
  if (Number.isNaN(date.getTime())) {
    throw new ApiError(422, "invalid_date", `The ${label} date is invalid.`);
  }
  return date;
}

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    const from = parseBoundary(request.nextUrl.searchParams.get("from"), "from");
    const to = parseBoundary(request.nextUrl.searchParams.get("to"), "to", true);
    return json({ events: listEvents(user.id, from, to) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const input = await readJson(request, eventCreateSchema);
    const event = createEvent(user.id, {
      title: input.title,
      description: input.description,
      startsAt: input.startsAt,
      endsAt: input.endsAt,
      allDay: input.allDay,
      color: input.color,
      reminderMinutes: input.reminderMinutes ?? null,
      taskId: input.taskId ?? null,
      goalId: input.goalId ?? null,
    });
    return json({ event }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

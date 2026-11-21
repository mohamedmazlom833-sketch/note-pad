import { NextRequest } from "next/server";
import { handleApiError, json, requireApiUser } from "@/lib/api";
import { buildNotifications } from "@/lib/data/notifications";
import { dateKey, isValidDateKey } from "@/lib/utils";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    const todayParam = request.nextUrl.searchParams.get("today");
    const nowParam = request.nextUrl.searchParams.get("now");
    const today = todayParam && isValidDateKey(todayParam) ? todayParam : dateKey();
    const now = nowParam ? new Date(nowParam) : new Date();
    return json({
      notifications: buildNotifications(
        user.id,
        today,
        Number.isNaN(now.getTime()) ? new Date() : now,
      ),
    });
  } catch (error) {
    return handleApiError(error);
  }
}

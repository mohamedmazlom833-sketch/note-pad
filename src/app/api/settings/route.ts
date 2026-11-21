import { NextRequest } from "next/server";
import { handleApiError, json, readJson, requireApiUser } from "@/lib/api";
import { findUserById, updateUserLocale, updateUserName } from "@/lib/local-user";
import { getSettings, updateSettingsFields } from "@/lib/data/settings";
import { settingsUpdateSchema } from "@/lib/validation";

export async function GET(request: NextRequest) {
  try {
    const user = await requireApiUser(request);
    return json({ user, settings: getSettings(user.id) });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const input = await readJson(request, settingsUpdateSchema);
    if (input.name !== undefined) updateUserName(user.id, input.name);
    if (input.locale !== undefined) updateUserLocale(user.id, input.locale);
    const settings = updateSettingsFields(user.id, {
      notificationsEnabled: input.notificationsEnabled,
      browserNotifications: input.browserNotifications,
      reminderMinutes: input.reminderMinutes,
      weekStartsOn: input.weekStartsOn,
    });
    return json({ user: findUserById(user.id), settings });
  } catch (error) {
    return handleApiError(error);
  }
}

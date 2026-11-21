import { NextRequest } from "next/server";
import { ApiError, handleApiError, json, requireApiUser } from "@/lib/api";
import { getNote } from "@/lib/data/notes";
import {
  createAttachment,
  detectImageType,
  MAX_ATTACHMENT_BYTES,
} from "@/lib/data/attachments";
import { consumeRateLimit, rateLimitLabel } from "@/lib/rate-limit";
import { idSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const user = await requireApiUser(request, { mutation: true });
    const limit = consumeRateLimit(rateLimitLabel("upload", user.id), 120, 60 * 60 * 1000);
    if (!limit.allowed) {
      throw new ApiError(429, "rate_limited", "Too many uploads. Please try again later.");
    }

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new ApiError(400, "invalid_form", "Expected a multipart form.");
    }

    const noteIdRaw = formData.get("noteId");
    const file = formData.get("file");
    const noteId = typeof noteIdRaw === "string" ? idSchema.safeParse(noteIdRaw) : null;
    if (!noteId || !noteId.success) {
      throw new ApiError(422, "invalid_note", "A valid note is required for attachments.");
    }
    if (!(file instanceof File)) {
      throw new ApiError(422, "invalid_file", "Choose an image to upload.");
    }
    if (!getNote(user.id, noteId.data)) {
      throw new ApiError(404, "not_found", "Note was not found.");
    }
    if (file.size <= 0 || file.size > MAX_ATTACHMENT_BYTES) {
      throw new ApiError(
        413,
        "file_too_large",
        "Images must be smaller than 5 MB.",
      );
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    const detected = detectImageType(bytes);
    if (!detected) {
      throw new ApiError(
        415,
        "unsupported_file",
        "Only JPEG, PNG, WebP and GIF images are supported.",
      );
    }

    const safeName =
      file.name.replace(/[\\/]/g, "").replace(/[\u0000-\u001f]/g, "").slice(0, 200) ||
      `image.${detected.ext}`;

    const attachment = createAttachment({
      userId: user.id,
      noteId: noteId.data,
      filename: safeName,
      mimeType: detected.mime,
      ext: detected.ext,
      bytes,
    });

    return json({ attachment }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

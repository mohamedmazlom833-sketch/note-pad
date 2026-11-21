"use client";

export type ApiErrorFields = Record<string, string>;

export class ApiClientError extends Error {
  status: number;
  code: string;
  fields?: ApiErrorFields;

  constructor(status: number, code: string, message: string, fields?: ApiErrorFields) {
    super(message);
    this.name = "ApiClientError";
    this.status = status;
    this.code = code;
    this.fields = fields;
  }
}

type ErrorBody = {
  error?: string;
  code?: string;
  fields?: ApiErrorFields;
};

export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, {
      ...init,
      credentials: "same-origin",
      headers: {
        Accept: "application/json",
        ...(init.headers ?? {}),
      },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new ApiClientError(0, "network", "Could not reach the server.");
  }

  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const body = (payload ?? {}) as ErrorBody;
    const apiError = new ApiClientError(
      response.status,
      body.code || (response.status === 401 ? "not_authenticated" : "server_error"),
      body.error || "Request failed.",
      body.fields,
    );
    throw apiError;
  }

  return payload as T;
}

export function jsonRequest(body: unknown): RequestInit {
  return {
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  };
}

export async function downloadFile(url: string, fallbackName: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(url, { credentials: "same-origin" });
  } catch {
    throw new ApiClientError(0, "network", "Could not reach the server.");
  }
  if (!response.ok) {
    let code = "server_error";
    try {
      const body = (await response.json()) as ErrorBody;
      code = body.code || code;
    } catch {
      // Keep the generic error.
    }
    throw new ApiClientError(response.status, code, "Export failed.");
  }
  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition");
  const match = disposition?.match(/filename="([^"]+)"/);
  const filename = match?.[1] || fallbackName;
  const objectUrl = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = objectUrl;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
}

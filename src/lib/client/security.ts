"use client";

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    textarea.style.pointerEvents = "none";
    document.body.appendChild(textarea);
    textarea.select();
    const success = document.execCommand("copy");
    textarea.remove();
    return success;
  } catch {
    return false;
  }
}

/** Best-effort clipboard clearing, only when the clipboard still contains our value. */
export function scheduleClipboardClear(expected: string, delayMs = 30_000): void {
  setTimeout(async () => {
    try {
      if (!navigator.clipboard?.readText) return;
      const current = await navigator.clipboard.readText();
      if (current === expected) await navigator.clipboard.writeText("");
    } catch {
      // Clipboard permissions vary by browser; clearing is best-effort.
    }
  }, delayMs);
}

export function generateStrongPassword(length = 20): string {
  const upper = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lower = "abcdefghijkmnopqrstuvwxyz";
  const digits = "23456789";
  const symbols = "!@#$%^&*()-_=+[]{}";
  const all = upper + lower + digits + symbols;
  const bytes = new Uint32Array(length);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes, (value, index) => {
    if (index === 0) return upper[value % upper.length];
    if (index === 1) return lower[value % lower.length];
    if (index === 2) return digits[value % digits.length];
    if (index === 3) return symbols[value % symbols.length];
    return all[value % all.length];
  });
  const shuffleBytes = new Uint32Array(chars.length);
  crypto.getRandomValues(shuffleBytes);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = shuffleBytes[i] % (i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

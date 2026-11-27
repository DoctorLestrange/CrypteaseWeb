export const MAX_TEXT_FILE_BYTES = 10 * 1024 * 1024; // 10 MiB (matches Java Cryptease)
export const MAX_KEY_FILE_BYTES = 4096; // 4 KiB (matches Java Cryptease)

function formatByteLimit(bytes: number): string {
  if (bytes >= 1024 * 1024 && bytes % (1024 * 1024) === 0) {
    return `${bytes / (1024 * 1024)} MiB (${bytes.toLocaleString()} bytes)`;
  }
  if (bytes >= 1024 && bytes % 1024 === 0) {
    return `${bytes / 1024} KiB (${bytes.toLocaleString()} bytes)`;
  }
  return `${bytes.toLocaleString()} bytes`;
}

export async function readLocalTextFile(
  file: File,
  maxBytes: number,
  description: string,
): Promise<string> {
  if (file.size > maxBytes) {
    throw new Error(
      `The selected ${description} is too large (${file.size.toLocaleString()} bytes). Maximum supported size is ${formatByteLimit(maxBytes)}.`,
    );
  }
  const buffer = await file.arrayBuffer();
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    return decoder.decode(buffer);
  } catch {
    throw new Error(
      `The selected ${description} is not valid UTF-8 text and cannot be loaded.`,
    );
  }
}

export function downloadLocalTextFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export async function writeClipboardText(text: string): Promise<boolean> {
  if (!text) return false;
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall back to execCommand inside sandboxed iframes
    }
  }
  try {
    const helper = document.createElement('textarea');
    helper.value = text;
    helper.setAttribute('readonly', '');
    helper.style.position = 'fixed';
    helper.style.left = '-9999px';
    document.body.appendChild(helper);
    helper.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(helper);
    return ok;
  } catch {
    return false;
  }
}

export async function readClipboardText(): Promise<{ ok: true; text: string } | { ok: false; reason: string }> {
  if (!navigator.clipboard?.readText) {
    return {
      ok: false,
      reason: 'Browser blocked clipboard read. Press Ctrl+V (or Cmd+V) directly in Input Text.',
    };
  }
  try {
    const text = await navigator.clipboard.readText();
    return { ok: true, text };
  } catch {
    return {
      ok: false,
      reason: 'Clipboard permission denied by browser. Press Ctrl+V (or Cmd+V) in Input Text.',
    };
  }
}

export function formatCharCount(count: number): string {
  return `${count.toLocaleString()} ${count === 1 ? 'char' : 'chars'}`;
}

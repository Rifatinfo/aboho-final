import type { ContentForm } from "./form-state";

/**
 * A copy of unsaved edits kept in this browser, so a closed tab, a crash or a
 * lost connection doesn't lose work. Removed once the item is saved.
 */
export interface DraftBackup {
  form: ContentForm;
  /** The server version (updatedAt) the edits were made on; null for new items. */
  base: string | null;
  at: number;
}

const PREFIX = "abaha-draft:";
const MAX_AGE = 14 * 24 * 3600_000;

export const draftKey = (id: string | null | undefined, type?: string | null) => (id ? id : `new:${type ?? "any"}`);

export function readDraft(key: string): DraftBackup | null {
  try {
    const raw = window.localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const value = JSON.parse(raw) as DraftBackup;
    if (!value?.form || typeof value.at !== "number" || Date.now() - value.at > MAX_AGE) {
      window.localStorage.removeItem(PREFIX + key);
      return null;
    }
    return value;
  } catch {
    return null;
  }
}

export function writeDraft(key: string, value: DraftBackup) {
  try {
    window.localStorage.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    // Storage full or disabled: the server copy is still the source of truth.
  }
}

export function removeDraft(key: string) {
  try {
    window.localStorage.removeItem(PREFIX + key);
  } catch {
    // ignore
  }
}

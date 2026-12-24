import type { ExportSnapshot, ImportConflict, ImportPlan, JournalEntry } from './types';
import { isValidDateKey, formatDateLabel } from './date';
import { countWords, generateId } from './text';

export function exportAsJson(snapshot: ExportSnapshot): string {
  return JSON.stringify(snapshot, null, 2);
}

export function exportAsMarkdown(entries: JournalEntry[]): string {
  const sorted = [...entries].sort((a, b) => {
    if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
    return a.createdAt - b.createdAt;
  });

  const header = [
    '# Deer Diary Archive',
    '',
    `Exported: ${new Date().toLocaleString()}`,
    `Entries: ${sorted.length}`,
    '',
    '---',
    '',
  ].join('\n');

  const sections = sorted.map((entry) => {
    const dateTitle = formatDateLabel(entry.dateKey, 'long');
    const heading = entry.title?.trim()
      ? `## ${entry.dateKey} — ${entry.title.trim()}`
      : `## ${dateTitle} (${entry.dateKey})`;
    const meta = `_${entry.wordCount} ${entry.wordCount === 1 ? 'word' : 'words'}_`;
    return [heading, meta, '', entry.body.trim(), '', '---', ''].join('\n');
  });

  return header + sections.join('\n');
}

export function exportAsPlainText(entries: JournalEntry[]): string {
  const sorted = [...entries].sort((a, b) => {
    if (a.dateKey !== b.dateKey) return a.dateKey.localeCompare(b.dateKey);
    return a.createdAt - b.createdAt;
  });

  return sorted
    .map((entry) => {
      const titleLine = entry.title?.trim() ? ` - ${entry.title.trim()}` : '';
      return `[${entry.dateKey}${titleLine}]\n${entry.body.trim()}\n`;
    })
    .join('\n---\n\n');
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function isValidEntryCandidate(raw: unknown): raw is Record<string, unknown> {
  if (typeof raw !== 'object' || raw === null) return false;
  const obj = raw as Record<string, unknown>;
  return typeof obj.body === 'string' && typeof obj.dateKey === 'string' && isValidDateKey(obj.dateKey);
}

function coerceEntry(raw: Record<string, unknown>): JournalEntry {
  const now = Date.now();
  const body = String(raw.body ?? '');
  const title = typeof raw.title === 'string' && raw.title.trim() ? raw.title : undefined;
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id : generateId(),
    dateKey: String(raw.dateKey),
    title,
    body,
    format: 'plain',
    createdAt: typeof raw.createdAt === 'number' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : now,
    wordCount: countWords(body),
    mood: typeof raw.mood === 'string' ? raw.mood : undefined,
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t): t is string => typeof t === 'string') : undefined,
    attachments: Array.isArray(raw.attachments)
      ? raw.attachments.filter((a): a is string => typeof a === 'string')
      : undefined,
    pluginData:
      typeof raw.pluginData === 'object' && raw.pluginData !== null
        ? (raw.pluginData as Record<string, unknown>)
        : undefined,
  };
}

export function parseImportJson(rawText: string): ExportSnapshot {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('This file is not valid JSON.');
  }

  if (typeof parsed !== 'object' || parsed === null) {
    throw new Error('Backup format is not recognized.');
  }

  const obj = parsed as Record<string, unknown>;
  const rawEntries = Array.isArray(obj.entries) ? obj.entries : Array.isArray(parsed) ? parsed : null;

  if (!rawEntries) {
    throw new Error('No entries array found in this backup file.');
  }

  const validEntries = rawEntries.filter(isValidEntryCandidate).map(coerceEntry);

  return {
    app: 'deer-diary',
    schemaVersion: typeof obj.schemaVersion === 'number' ? obj.schemaVersion : 1,
    exportedAt: typeof obj.exportedAt === 'number' ? obj.exportedAt : Date.now(),
    exportedAtIso:
      typeof obj.exportedAtIso === 'string' ? obj.exportedAtIso : new Date().toISOString(),
    entryCount: validEntries.length,
    entries: validEntries,
    preferences:
      typeof obj.preferences === 'object' && obj.preferences !== null
        ? (obj.preferences as ExportSnapshot['preferences'])
        : undefined,
  };
}

export function buildImportPlan(
  snapshot: ExportSnapshot,
  existingEntries: JournalEntry[]
): ImportPlan {
  const existingById = new Map(existingEntries.map((e) => [e.id, e]));
  const toAdd: JournalEntry[] = [];
  const identical: JournalEntry[] = [];
  const conflicts: ImportConflict[] = [];

  for (const incoming of snapshot.entries) {
    const sameId = existingById.get(incoming.id);
    if (!sameId) {
      toAdd.push(incoming);
      continue;
    }

    const matches =
      sameId.dateKey === incoming.dateKey &&
      (sameId.title ?? '') === (incoming.title ?? '') &&
      sameId.body === incoming.body;

    if (matches) {
      identical.push(incoming);
    } else {
      conflicts.push({
        existing: sameId,
        incoming,
        reason: 'same-id',
      });
    }
  }

  return { snapshot, toAdd, identical, conflicts };
}

import type { SavedRecord } from '../types/calculator';

const STORAGE_KEY = 'suixintui_creator_roi_records_v2';

export function loadSavedRecords(): SavedRecord[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedRecord =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        item.inputs &&
        typeof item.inputs.commissionRate === 'number' &&
        item.snapshot &&
        typeof item.snapshot.netProfit === 'number'
    );
  } catch {
    return [];
  }
}

export function saveRecordsToStorage(records: SavedRecord[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}

export function triggerFileDownload(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

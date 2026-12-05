import type { SavedScenario } from '../types/calculator';

const SCENARIOS_KEY = 'suixintui_roi_scenarios_v1';

export function loadSavedScenarios(): SavedScenario[] {
  try {
    const raw = window.localStorage.getItem(SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedScenario =>
        item &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        (item.role === 'merchant' || item.role === 'creator') &&
        item.snapshot &&
        typeof item.snapshot.totalSpend === 'number'
    );
  } catch {
    return [];
  }
}

export function saveScenariosToStorage(scenarios: SavedScenario[]): void {
  try {
    window.localStorage.setItem(SCENARIOS_KEY, JSON.stringify(scenarios));
  } catch {
    // Ignore storage quota errors in restricted environments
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

import type { Guide } from '../types';
import { SAMPLE_GUIDES } from '../data/sampleGuides';

const STORAGE_KEY = 'wdily_guides_v1';

export function cloneSampleGuides(): Guide[] {
  return JSON.parse(JSON.stringify(SAMPLE_GUIDES)) as Guide[];
}

export function loadGuides(): Guide[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return cloneSampleGuides();
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return cloneSampleGuides();
    }
    return parsed as Guide[];
  } catch {
    return cloneSampleGuides();
  }
}

export function saveGuides(guides: Guide[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(guides));
  } catch {
    // Ignore quota/privacy errors gracefully
  }
}

export function resetAllGuides(): Guide[] {
  const fresh = cloneSampleGuides();
  saveGuides(fresh);
  return fresh;
}

import { createDefaultGiftData, TIMELINE_END_DATE, TIMELINE_MONTHS, TIMELINE_START_DATE } from '../data/defaults';
import { GiftData, TimelineEntry } from '../types/memory';

export function isValidTimelineDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  return dateStr >= TIMELINE_START_DATE && dateStr <= TIMELINE_END_DATE;
}

export function sortTimelineEntries(entries: TimelineEntry[]): TimelineEntry[] {
  return [...entries].sort((a, b) => {
    if (a.date !== b.date) {
      // Dated memories stay chronological. Order-only memories follow them in
      // the explicit order chosen by the administrator, never an invented date.
      if (!a.date) return 1;
      if (!b.date) return -1;
      return a.date.localeCompare(b.date);
    }
    const orderA = a.orderIndex ?? Number.MAX_SAFE_INTEGER;
    const orderB = b.orderIndex ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) {
      return orderA - orderB;
    }
    return a.id.localeCompare(b.id);
  });
}

export function moveTimelineEntry(
  entries: TimelineEntry[],
  id: string,
  direction: 'up' | 'down'
): TimelineEntry[] {
  const sorted = sortTimelineEntries(entries);
  const idx = sorted.findIndex((item) => item.id === id);
  if (idx === -1) return sorted;

  const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
  if (targetIdx < 0 || targetIdx >= sorted.length) return sorted;

  // Only swap orderIndex when items share the same date, or swap dates?
  // For chronological integrity, reorder within same date seamlessly;
  // across different dates, do not corrupt the real recorded date.
  const current = sorted[idx];
  const target = sorted[targetIdx];
  if (current.date !== target.date) return sorted;

  const sameDateItems = sorted.filter((item) => item.date === current.date);
  const localIdx = sameDateItems.findIndex((item) => item.id === current.id);
  const swapLocalIdx = direction === 'up' ? localIdx - 1 : localIdx + 1;
  if (swapLocalIdx < 0 || swapLocalIdx >= sameDateItems.length) return sorted;

  const reordered = [...sameDateItems];
  const [moved] = reordered.splice(localIdx, 1);
  reordered.splice(swapLocalIdx, 0, moved);

  const indexMap = new Map<string, number>();
  reordered.forEach((item, i) => indexMap.set(item.id, i));

  return sortTimelineEntries(
    entries.map((entry) =>
      indexMap.has(entry.id)
        ? { ...entry, orderIndex: indexMap.get(entry.id) }
        : entry
    )
  );
}

export function getMonthKey(dateStr: string): string {
  return dateStr.slice(0, 7);
}

export function countEntriesByMonth(entries: TimelineEntry[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const month of TIMELINE_MONTHS) {
    counts[month.key] = 0;
  }
  for (const entry of entries) {
    const key = getMonthKey(entry.date);
    if (key in counts) {
      counts[key] += 1;
    }
  }
  return counts;
}

export function calculateTimelineProgress(activeMonthKey: string | 'all'): number {
  if (activeMonthKey === 'all') return 100;
  const idx = TIMELINE_MONTHS.findIndex((m) => m.key === activeMonthKey);
  if (idx === -1) return 0;
  return Math.round(((idx + 1) / TIMELINE_MONTHS.length) * 100);
}

export function formatPortugueseDate(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return dateStr;
  const [year, month, day] = dateStr.split('-').map(Number);
  const months = [
    'janeiro',
    'fevereiro',
    'março',
    'abril',
    'maio',
    'junho',
    'julho',
    'agosto',
    'setembro',
    'outubro',
    'novembro',
    'dezembro',
  ];
  const monthName = months[month - 1];
  if (!monthName) return dateStr;
  return `${day} de ${monthName} de ${year}`;
}

export interface ComputedWrappedStats {
  memoriesCount: number;
  mediaCount: number;
  photosCount: number;
  videosCount: number;
  monthsCoveredCount: number;
  projectsDocumentedCount: number;
  frozenPhasesFilled: number;
  thomasPhasesFilled: number;
  giftsRevealedReadyCount: number;
}

export function computeWrappedStats(data: GiftData): ComputedWrappedStats {
  const memoriesCount = data.timeline.length;

  let photosCount = 0;
  let videosCount = 0;
  let otherFilesCount = 0;

  for (const entry of data.timeline) {
    for (const m of entry.media) {
      if (m.kind === 'video') videosCount += 1;
      else if (m.kind === 'image') photosCount += 1;
      else otherFilesCount += 1;
    }
  }

  for (const g of data.gallery) {
    if (g.kind === 'video') videosCount += 1;
    else photosCount += 1;
  }

  for (const phase of [...data.frozen.phases, ...data.thomas.phases]) {
    for (const m of phase.media) {
      if (m.kind === 'video') videosCount += 1;
      else if (m.kind === 'image') photosCount += 1;
      else otherFilesCount += 1;
    }
  }

  for (const attachment of data.attachments ?? []) {
    if (attachment.file.kind === 'video') videosCount += 1;
    else if (attachment.file.kind === 'image') photosCount += 1;
    else otherFilesCount += 1;
  }

  if (data.finalLetter.photoSrc.trim()) {
    photosCount += 1;
  }

  const monthSet = new Set(data.timeline.map((e) => getMonthKey(e.date)).filter(Boolean));
  const frozenPhasesFilled = data.frozen.phases.filter(
    (p) => p.content.trim().length > 0 || p.media.length > 0
  ).length;
  const thomasPhasesFilled = data.thomas.phases.filter(
    (p) => p.content.trim().length > 0 || p.media.length > 0
  ).length;

  let projectsDocumentedCount = 0;
  if (frozenPhasesFilled > 0 || data.frozen.specialMessage.trim().length > 0) {
    projectsDocumentedCount += 1;
  }
  if (thomasPhasesFilled > 0 || data.thomas.specialMessage.trim().length > 0) {
    projectsDocumentedCount += 1;
  }

  const giftsRevealedReadyCount = data.gifts.filter(
    (g) => g.message.trim().length > 0
  ).length;

  return {
    memoriesCount,
    mediaCount: photosCount + videosCount + otherFilesCount,
    photosCount,
    videosCount,
    monthsCoveredCount: monthSet.size,
    projectsDocumentedCount,
    frozenPhasesFilled,
    thomasPhasesFilled,
    giftsRevealedReadyCount,
  };
}

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/api/media/')) {
    return /^\/api\/media\/[a-zA-Z0-9_-]+\.[a-zA-Z0-9]+$/.test(trimmed);
  }
  if (trimmed.startsWith('data:image/') || trimmed.startsWith('data:video/') || trimmed.startsWith('data:audio/')) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeWebUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function validateImportedGiftData(raw: unknown): GiftData | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Partial<GiftData>;
  if (!obj.opening || !Array.isArray(obj.timeline) || !obj.frozen || !obj.thomas || !Array.isArray(obj.gallery) || !Array.isArray(obj.gifts) || !obj.finalLetter) {
    return null;
  }
  if (!Array.isArray(obj.frozen.phases) || !Array.isArray(obj.thomas.phases)) {
    return null;
  }
  const defaults = createDefaultGiftData();
  return {
    ...obj,
    music: { ...defaults.music, ...(obj.music ?? {}) },
    attachments: Array.isArray(obj.attachments) ? obj.attachments : [],
    presentation: { ...defaults.presentation, ...(obj.presentation ?? {}) },
  } as GiftData;
}

export function generateId(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

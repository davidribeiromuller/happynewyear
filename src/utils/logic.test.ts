import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefaultGiftData } from '../data/defaults';
import {
  calculateTimelineProgress,
  computeWrappedStats,
  countEntriesByMonth,
  formatPortugueseDate,
  isSafeMediaUrl,
  isSafeWebUrl,
  isValidTimelineDate,
  moveTimelineEntry,
  sortTimelineEntries,
  validateImportedGiftData,
} from './logic';

test('isValidTimelineDate enforces July 13 to December 31 2026 window', () => {
  assert.equal(isValidTimelineDate('2026-07-12'), false);
  assert.equal(isValidTimelineDate('2026-07-13'), true);
  assert.equal(isValidTimelineDate('2026-10-05'), true);
  assert.equal(isValidTimelineDate('2026-12-31'), true);
  assert.equal(isValidTimelineDate('2027-01-01'), false);
  assert.equal(isValidTimelineDate('invalid'), false);
});

test('sortTimelineEntries orders chronologically then by orderIndex', () => {
  const entries = [
    { id: 'c', date: '2026-12-01', title: 'Dez', description: '', category: 'Lugar', format: 'journal' as const, media: [] },
    { id: 'b2', date: '2026-08-10', title: 'Ago 2', description: '', category: 'Lugar', format: 'photo' as const, media: [], orderIndex: 1 },
    { id: 'b1', date: '2026-08-10', title: 'Ago 1', description: '', category: 'Lugar', format: 'letter' as const, media: [], orderIndex: 0 },
    { id: 'a', date: '2026-07-13', title: 'Início', description: '', category: 'Lugar', format: 'journal' as const, media: [] },
  ];
  const sorted = sortTimelineEntries(entries);
  assert.deepEqual(
    sorted.map((e) => e.id),
    ['a', 'b1', 'b2', 'c']
  );
});

test('moveTimelineEntry reorders entries sharing the same date without mutating dates', () => {
  const entries = [
    { id: 'e1', date: '2026-08-15', title: 'Primeiro', description: '', category: 'Conversa', format: 'journal' as const, media: [], orderIndex: 0 },
    { id: 'e2', date: '2026-08-15', title: 'Segundo', description: '', category: 'Conversa', format: 'photo' as const, media: [], orderIndex: 1 },
    { id: 'e3', date: '2026-09-01', title: 'Setembro', description: '', category: 'Lugar', format: 'letter' as const, media: [], orderIndex: 0 },
  ];
  const moved = moveTimelineEntry(entries, 'e2', 'up');
  assert.deepEqual(
    moved.map((e) => e.id),
    ['e2', 'e1', 'e3']
  );
  // Cannot reorder across different dates
  const unchanged = moveTimelineEntry(moved, 'e3', 'up');
  assert.deepEqual(
    unchanged.map((e) => e.id),
    ['e2', 'e1', 'e3']
  );
});

test('computeWrappedStats starts at zero with default honest empty data', () => {
  const data = createDefaultGiftData();
  const stats = computeWrappedStats(data);
  assert.equal(stats.memoriesCount, 0);
  assert.equal(stats.mediaCount, 0);
  assert.equal(stats.projectsDocumentedCount, 0);
  assert.equal(stats.giftsRevealedReadyCount, 0);
});

test('computeWrappedStats counts real saved memories, media, projects, and gifts', () => {
  const data = createDefaultGiftData();
  data.timeline.push({
    id: 'm1',
    date: '2026-07-20',
    title: 'Dia',
    description: 'Texto',
    category: 'Lugar',
    format: 'photo',
    media: [{ id: 'i1', kind: 'image', src: 'https://example.com/a.jpg' }],
  });
  data.gallery.push({
    id: 'g1',
    kind: 'video',
    src: 'https://example.com/v.mp4',
    title: 'Video',
    caption: '',
    handwrittenNote: '',
    date: '2026-08-01',
    aspect: 'landscape',
  });
  data.frozen.phases[0].content = 'História real';
  data.gifts[0].message = 'Promessa para 2027';
  data.finalLetter.photoSrc = 'https://example.com/final.jpg';

  const stats = computeWrappedStats(data);
  assert.equal(stats.memoriesCount, 1);
  assert.equal(stats.photosCount, 2);
  assert.equal(stats.videosCount, 1);
  assert.equal(stats.mediaCount, 3);
  assert.equal(stats.monthsCoveredCount, 1);
  assert.equal(stats.projectsDocumentedCount, 1);
  assert.equal(stats.giftsRevealedReadyCount, 1);
});

test('month counts, progress, and Portuguese date formatting work accurately', () => {
  const counts = countEntriesByMonth([
    { id: '1', date: '2026-07-13', title: '', description: '', category: '', format: 'journal', media: [] },
    { id: '2', date: '2026-07-29', title: '', description: '', category: '', format: 'journal', media: [] },
    { id: '3', date: '2026-12-31', title: '', description: '', category: '', format: 'journal', media: [] },
  ]);
  assert.equal(counts['2026-07'], 2);
  assert.equal(counts['2026-08'], 0);
  assert.equal(counts['2026-12'], 1);

  assert.equal(calculateTimelineProgress('2026-07'), 17);
  assert.equal(calculateTimelineProgress('2026-12'), 100);
  assert.equal(formatPortugueseDate('2026-07-13'), '13 de julho de 2026');
  assert.equal(formatPortugueseDate('2026-12-31'), '31 de dezembro de 2026');
});

test('URL safety checks reject dangerous schemes and validate backup payload', () => {
  assert.equal(isSafeMediaUrl('https://example.com/pic.jpg'), true);
  assert.equal(isSafeMediaUrl('data:image/png;base64,abc'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);
  assert.equal(isSafeWebUrl('https://example.com'), true);
  assert.equal(isSafeWebUrl('javascript:void(0)'), false);

  const valid = createDefaultGiftData();
  assert.ok(validateImportedGiftData(valid));
  assert.equal(validateImportedGiftData({ foo: 'bar' }), null);
});

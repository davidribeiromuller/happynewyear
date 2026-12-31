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

test('sortTimelineEntries keeps order-only memories after dated ones without inventing dates', () => {
  const entries = [
    { id: 'undated-2', date: '', title: '', description: 'Segundo', category: '', format: 'journal' as const, media: [], orderIndex: 1 },
    { id: 'dated', date: '2026-08-10', title: 'Data real', description: '', category: '', format: 'journal' as const, media: [] },
    { id: 'undated-1', date: '', title: '', description: 'Primeiro', category: '', format: 'journal' as const, media: [], orderIndex: 0 },
  ];
  const sorted = sortTimelineEntries(entries);
  assert.deepEqual(sorted.map((entry) => entry.id), ['dated', 'undated-1', 'undated-2']);
  assert.equal(sorted[1].date, '');
});

test('default letters preserve the supplied text and the presentation has no Wrapped chapter', () => {
  const data = createDefaultGiftData();
  assert.equal(data.opening.letterBody, "The war is over, isn't it?\n\nMuito obrigado por tudo esse ano, acho que não existem palavras que descrevam o quanto você adicionou depois de entrar na minha vida, desafios foram mais fáceis de se passar, sorrisos mais frequentes, talvez um soninho a mais, mas não me arrependo de nada. Espero que goste.");
  assert.equal(data.opening.letterSignature, 'Com amor, yours.');
  assert.equal(data.finalLetter.body, 'Foram muitos desafios, dias difíceis que muitas vezes só esperávamos acabar, mas vendo agora, tudo isso foi para nosso próprio aprendizado e construção, cada um deles mudou algo em nós, seja mentalmente ou no nosso espírito. Deus agiu de maneiras incríveis nas nossas vidas, na vida do seu tio, em situations inesperadas, até mesmo na maneira que nos conhecemos (muito obrigado 🙌🏼).');
  assert.equal(data.finalLetter.signature, 'Espero que tenha gostado. Eu te amo, como ALL **fire*"*');
  assert.deepEqual(data.presentation.chapterOrder, ['opening', 'memories', 'gifts', 'final']);
  assert.equal(data.gallery.length, 7);
  assert.ok(data.gallery.every((item) => !item.title && !item.caption && !item.handwrittenNote && !item.date));
});

test('default timeline preserves the twenty supplied filenames, captions, and dates', () => {
  const data = createDefaultGiftData();
  const files = [
    'primeiro cafuné.jpeg',
    'Agora first date.jpeg',
    'AMOOOO.jpeg',
    'Connected minds.jpeg',
    'David Colado.jpeg',
    'Dez12.jpeg',
    'Futura Adotada.jpeg',
    'Gabriela Colada.jpeg',
    'julho13.jpeg',
    'Kinda first date.jpeg',
    'LINDONA.jpeg',
    'Mandrakes.jpeg',
    'Não gritaremos.jpeg',
    'Nem a MO.jpeg',
    'Ogro, não. CICLOPE.jpeg',
    'out13.jpeg',
    'papai NOEL.jpeg',
    'Para todos os garotos que amei, é rui...jpeg',
    'Presentesss.jpeg',
    'Primeiro buquê.jpeg',
  ];
  const expectedDates: Record<string, string> = {
    'Dez12.jpeg': '2026-12-12',
    'julho13.jpeg': '2026-07-13',
    'out13.jpeg': '2026-10-13',
  };

  assert.equal(data.timeline.length, files.length);
  assert.deepEqual(
    data.timeline.map((entry) => entry.media[0]?.path),
    files.map((_, index) => `src/assets/images/timeline-${String(index + 1).padStart(2, '0')}.jpeg`)
  );
  assert.deepEqual(
    data.timeline.map((entry) => entry.caption),
    files.map((file) => file.slice(0, file.length - '.jpeg'.length))
  );
  assert.deepEqual(
    data.timeline.map((entry) => entry.date),
    files.map((file) => expectedDates[file] ?? '')
  );
  assert.ok(data.timeline.every((entry) => !entry.title && entry.format === 'photo' && entry.media.length === 1));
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

test('computeWrappedStats starts with the supplied timeline and gallery photos', () => {
  const data = createDefaultGiftData();
  const stats = computeWrappedStats(data);
  assert.equal(stats.memoriesCount, 20);
  assert.equal(stats.photosCount, 27);
  assert.equal(stats.mediaCount, 27);
  assert.equal(stats.projectsDocumentedCount, 0);
  assert.equal(stats.giftsRevealedReadyCount, 4);
});

test('default gifts contain the corrected 2027 messages', () => {
  const data = createDefaultGiftData();
  assert.deepEqual(data.gifts.map((gift) => gift.message), [
    'te amar, te respeitar, te conhecer mais, te entender e muito mais',
    'Ser seu, e nós sermos de Cristo',
    'Experimentar cada vez do amor que cresce todos os dias entre nós dois.',
    'Rir, chorar, celebrar, enfrentar dificuldades, ficar juntos, conversar, nos entendermos, nos perfeccionar, crescer espiritualmente e pessoalmente, mas tudo juntos!!',
  ]);
});

test('computeWrappedStats counts real saved memories, media, projects, and gifts', () => {
  const data = createDefaultGiftData();
  data.gifts.forEach((gift) => { gift.message = ''; });
  data.timeline = [];
  data.timeline.push({
    id: 'm1',
    date: '2026-07-20',
    title: 'Dia',
    description: 'Texto',
    category: 'Lugar',
    format: 'photo',
    media: [{ id: 'i1', kind: 'image', src: 'https://example.com/a.jpg' }],
  });
  data.gallery = [];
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

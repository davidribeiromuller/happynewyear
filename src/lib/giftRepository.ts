import { createDefaultGiftData } from '../data/defaults';
import type {
  GalleryItem,
  GiftData,
  GiftDigit,
  ContentAttachment,
  MediaItem,
  MediaKind,
  MemoryFormat,
  ProjectPhase,
  TimelineEntry,
} from '../types/memory';
import { getSupabaseClient, isSupabaseConfigured, requireSupabaseClient } from './supabase';
import { removeStorageFileIfOwned, resolveStoragePublicUrl } from './supabaseStorage';
import type { StorageBucket, UploadKind } from './supabaseHelpers';

// -----------------------------------------------------------------------------
// Row types mirroring supabase/schema.sql
// -----------------------------------------------------------------------------
export interface TimelineMemoryRow {
  id: string;
  title: string;
  description: string;
  event_date: string | null;
  location: string;
  category: string;
  format: MemoryFormat;
  caption: string;
  media: MediaItem[];
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectRow {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  content: string;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProjectStageRow {
  id: string;
  project_id: string;
  stage_key: string;
  label: string;
  title: string;
  description: string;
  stage_date: string | null;
  image_path: string;
  video_path: string;
  media: MediaItem[];
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface GalleryItemRow {
  id: string;
  title: string;
  description: string;
  handwritten_note: string;
  media_path: string;
  media_type: 'image' | 'video';
  aspect: 'portrait' | 'landscape' | 'square';
  event_date: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface SiteContentRow {
  id: string;
  content_key: string;
  title: string;
  content: string;
  updated_at: string;
}

export interface Gift2027Row {
  id: string;
  number_position: number;
  digit: string;
  label: string;
  gift_type: 'Promessa' | 'Desejo' | 'Experiência' | 'Mensagem';
  title: string;
  message: string;
  display_order: number;
  is_published: boolean;
  updated_at: string;
}

export interface SiteSettingRow {
  id: string;
  setting_key: string;
  setting_value: string;
  updated_at: string;
}

export interface MediaFileRow {
  id: string;
  bucket: StorageBucket;
  storage_path: string;
  original_name: string;
  display_name: string;
  category: string;
  description: string;
  caption: string;
  mime_type: string;
  file_ext: string;
  size_bytes: number;
  kind: UploadKind;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface ContentAttachmentRow {
  id: string;
  target_type: string;
  target_id: string;
  file_id: string;
  caption: string;
  display_order: number;
  created_at: string;
}

export interface AdminSnapshot {
  timeline: TimelineMemoryRow[];
  projects: ProjectRow[];
  stages: ProjectStageRow[];
  gallery: GalleryItemRow[];
  siteContent: SiteContentRow[];
  gifts: Gift2027Row[];
  siteSettings: SiteSettingRow[];
  files: MediaFileRow[];
  attachments: ContentAttachmentRow[];
  giftData: GiftData;
}

function normalizeMediaKind(value: unknown): MediaKind {
  return value === 'video' || value === 'audio' || value === 'document' || value === 'file'
    ? value
    : 'image';
}

function mapMediaArray(items: unknown, bucket: StorageBucket): MediaItem[] {
  if (!Array.isArray(items)) return [];
  return items
    .filter((m): m is Record<string, unknown> => Boolean(m && typeof m === 'object'))
    .map((m, idx) => {
      const rawSrc = typeof m.src === 'string' && m.src ? m.src : typeof m.path === 'string' ? m.path : '';
      const rawBucket = typeof m.bucket === 'string' ? m.bucket as StorageBucket : bucket;
      return {
        id: typeof m.id === 'string' && m.id ? m.id : `media-${idx}`,
        kind: normalizeMediaKind(m.kind),
        src: resolveStoragePublicUrl(rawBucket, rawSrc),
        caption: typeof m.caption === 'string' ? m.caption : undefined,
        name: typeof m.name === 'string' ? m.name : undefined,
        description: typeof m.description === 'string' ? m.description : undefined,
        mimeType: typeof m.mimeType === 'string' ? m.mimeType : undefined,
        sizeBytes: typeof m.sizeBytes === 'number' ? m.sizeBytes : undefined,
        path: typeof m.path === 'string' ? m.path : undefined,
        bucket: rawBucket,
        fileId: typeof m.fileId === 'string' ? m.fileId : undefined,
      };
    })
    .filter((m) => m.src.length > 0);
}

function mediaFileToItem(row: MediaFileRow): MediaItem {
  return {
    id: row.id,
    fileId: row.id,
    kind: row.kind,
    src: resolveStoragePublicUrl(row.bucket, row.storage_path),
    path: row.storage_path,
    bucket: row.bucket,
    name: row.display_name || row.original_name,
    description: row.description,
    caption: row.caption,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
  };
}

function parseChapterOrder(value: string | undefined, fallback: string[]): string[] {
  if (!value) return fallback;
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return fallback;
    const allowed = new Set(['opening', 'memories', 'gifts', 'final']);
    const result = parsed.filter((item): item is string => typeof item === 'string' && allowed.has(item));
    return result.length === fallback.length && new Set(result).size === result.length ? result : fallback;
  } catch {
    return fallback;
  }
}

function mapSnapshotToGiftData(
  timelineRows: TimelineMemoryRow[],
  projectRows: ProjectRow[],
  stageRows: ProjectStageRow[],
  galleryRows: GalleryItemRow[],
  contentRows: SiteContentRow[],
  giftRows: Gift2027Row[],
  settingRows: SiteSettingRow[],
  fileRows: MediaFileRow[],
  attachmentRows: ContentAttachmentRow[],
  onlyPublished = false
): GiftData {
  const defaults = createDefaultGiftData();
  const contentMap = new Map(contentRows.map((r) => [r.content_key, r.content]));
  const settingMap = new Map(settingRows.map((r) => [r.setting_key, r.setting_value]));
  const fileMap = new Map(fileRows.map((r) => [r.id, r]));
  const presentationPublished = settingMap.get('presentation_published') !== 'false';
  const timelineIds = new Set(timelineRows.map((row) => row.id));
  const galleryIds = new Set(galleryRows.map((row) => row.id));
  const giftIds = new Set(giftRows.map((row) => row.id));
  const targetIsVisible = (targetType: string, targetId: string): boolean => {
    if (targetType === 'timeline') return timelineIds.has(targetId);
    if (targetType === 'gallery') return galleryIds.has(targetId);
    if (targetType === 'gift') return giftIds.has(targetId);
    if (targetType === 'project') {
      return projectRows.some((project) => project.slug === targetId || project.id === targetId);
    }
    if (targetType === 'project_stage') {
      const stage = stageRows.find((item) => item.id === targetId);
      return Boolean(stage && projectRows.some((project) => project.id === stage.project_id));
    }
    if (targetType === 'chapter') {
      return presentationPublished && ['opening', 'memories', 'gifts', 'final'].includes(targetId);
    }
    if (['opening_letter', 'final_letter', 'memories'].includes(targetType)) {
      return presentationPublished;
    }
    return false;
  };
  const attachments: ContentAttachment[] = [];
  for (const row of attachmentRows) {
    const file = fileMap.get(row.file_id);
    if (!file || (onlyPublished && !file.is_published)) continue;
    if (onlyPublished && !targetIsVisible(row.target_type, row.target_id)) continue;
    attachments.push({
      id: row.id,
      targetType: row.target_type,
      targetId: row.target_id,
      file: mediaFileToItem(file),
      caption: row.caption || undefined,
      displayOrder: row.display_order,
    });
  }
  attachments.sort((a, b) => (a.displayOrder ?? 0) - (b.displayOrder ?? 0));

  const timeline: TimelineEntry[] = timelineRows.map((row) => ({
    id: row.id,
    date: row.event_date ?? '',
    title: row.title,
    description: row.description,
    location: row.location || undefined,
    category: row.category || 'Momento especial',
    format: row.format || 'journal',
    caption: row.caption || undefined,
    media: mapMediaArray(row.media, 'memories'),
    orderIndex: row.display_order,
  }));

  const buildProject = (
    slug: 'frozen' | 'thomas-birthday',
    fallback: GiftData['frozen']
  ): GiftData['frozen'] => {
    const project = projectRows.find((p) => p.slug === slug);
    if (!project) return { ...fallback, published: false };
    const stages = stageRows
      .filter((s) => s.project_id === project.id)
      .sort((a, b) => a.display_order - b.display_order);

    const mappedPhases: ProjectPhase[] =
      stages.length > 0
        ? stages.map((s, idx) => {
            const mediaList = mapMediaArray(s.media, 'projects');
            if (mediaList.length === 0) {
              if (s.image_path) {
                mediaList.push({
                  id: `${s.id}-img`,
                  kind: 'image',
                  src: resolveStoragePublicUrl('projects', s.image_path),
                });
              }
              if (s.video_path) {
                mediaList.push({
                  id: `${s.id}-vid`,
                  kind: 'video',
                  src: resolveStoragePublicUrl('projects', s.video_path),
                });
              }
            }
            return {
              id: s.id,
              key: s.stage_key || `stage-${idx + 1}`,
              label: s.label || `${String(idx + 1).padStart(2, '0')}. ${s.title}`,
              title: s.title,
              content: s.description,
              media: mediaList,
            };
          })
        : fallback.phases;

    return {
      id: slug === 'frozen' ? 'frozen' : 'thomas',
      title: project.title || fallback.title,
      subtitle: project.subtitle || fallback.subtitle,
      specialMessage: project.content || project.description || '',
      phases: mappedPhases,
      published: project.is_published,
    };
  };

  const gallery: GalleryItem[] = galleryRows.map((row) => ({
    id: row.id,
    kind: row.media_type === 'video' ? 'video' : 'image',
    src: resolveStoragePublicUrl('gallery', row.media_path),
    title: row.title,
    caption: row.description,
    handwrittenNote: row.handwritten_note || '',
    date: row.event_date || '',
    aspect: row.aspect || 'portrait',
  }));

  const gifts: GiftDigit[] =
    giftRows.length > 0
      ? [...giftRows]
          .sort((a, b) => a.number_position - b.number_position)
          .map((g) => ({
            id: g.id,
            digit: g.digit,
            index: g.number_position,
            label: g.label,
            title: g.title,
            message: g.message,
            type: g.gift_type,
          }))
      : [];

  const finalPhotoPath = contentMap.get('final_letter_photo_path') ?? '';
  const musicCoverPath = settingMap.get('music_cover_path') ?? '';
  const musicAudioPath = settingMap.get('music_audio_path') ?? '';

  return {
    version: 2,
    updatedAt: new Date().toISOString(),
    opening: {
      headline: contentMap.get('opening_headline') || defaults.opening.headline,
      subtitle: contentMap.get('opening_subtitle') || defaults.opening.subtitle,
      letterTitle: contentMap.get('opening_letter_title') || defaults.opening.letterTitle,
      letterBody:
        contentMap.has('opening_letter_body')
          ? contentMap.get('opening_letter_body') ?? ''
          : defaults.opening.letterBody,
      letterSignature: contentMap.get('opening_letter_signature') ?? '',
    },
    timeline,
    frozen: buildProject('frozen', defaults.frozen),
    thomas: buildProject('thomas-birthday', defaults.thomas),
    gallery,
    wrapped: {
      favoriteMomentsNote: contentMap.get('wrapped_favorite_moments') ?? '',
      importantDatesNote: contentMap.get('wrapped_important_dates') ?? '',
      specialSongsNote: contentMap.get('wrapped_special_songs') ?? '',
      definingExperiencesNote: contentMap.get('wrapped_defining_experiences') ?? '',
      yearClosingWord: contentMap.get('wrapped_closing_word') ?? '',
    },
    gifts,
    finalLetter: {
      title: contentMap.get('final_letter_title') || defaults.finalLetter.title,
      date: contentMap.get('final_letter_date') || defaults.finalLetter.date,
      body: contentMap.get('final_letter_body') ?? '',
      signature: contentMap.get('final_letter_signature') ?? '',
      photoSrc: finalPhotoPath ? resolveStoragePublicUrl('decorations', finalPhotoPath) : '',
      photoCaption: contentMap.get('final_letter_photo_caption') ?? '',
    },
    music: {
      title: settingMap.get('music_title') ?? '',
      artist: settingMap.get('music_artist') ?? '',
      coverSrc: musicCoverPath ? resolveStoragePublicUrl('decorations', musicCoverPath) : '',
      audioSrc: musicAudioPath ? resolveStoragePublicUrl('decorations', musicAudioPath) : '',
      youtubeMainId: settingMap.get('music_youtube_id') ?? defaults.music.youtubeMainId,
      youtubeFinalId: settingMap.get('final_music_youtube_id') ?? defaults.music.youtubeFinalId,
    },
    attachments,
    presentation: {
      chapterOrder: parseChapterOrder(settingMap.get('chapter_order'), defaults.presentation.chapterOrder),
      published: settingMap.get('presentation_published') !== 'false',
    },
  };
}

// -----------------------------------------------------------------------------
// Reads
// -----------------------------------------------------------------------------
async function fetchAllTables(onlyPublished: boolean): Promise<AdminSnapshot> {
  const client = requireSupabaseClient();

  let timelineQuery = client
    .from('timeline_memories')
    .select('*')
    .order('event_date', { ascending: true, nullsFirst: false })
    .order('display_order', { ascending: true });
  if (onlyPublished) timelineQuery = timelineQuery.eq('is_published', true);

  let projectsQuery = client
    .from('projects')
    .select('*')
    .order('display_order', { ascending: true });
  if (onlyPublished) projectsQuery = projectsQuery.eq('is_published', true);

  let galleryQuery = client
    .from('gallery_items')
    .select('*')
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });
  if (onlyPublished) galleryQuery = galleryQuery.eq('is_published', true);

  let filesQuery = client.from('media_files').select('*').order('display_order', { ascending: true });
  if (onlyPublished) filesQuery = filesQuery.eq('is_published', true);

  let giftsQuery = client.from('gifts_2027').select('*').order('number_position', { ascending: true });
  if (onlyPublished) giftsQuery = giftsQuery.eq('is_published', true);

  const [tlRes, prRes, stRes, glRes, scRes, gfRes, ssRes, fileRes, attachmentRes] = await Promise.all([
    timelineQuery,
    projectsQuery,
    client.from('project_stages').select('*').order('display_order', { ascending: true }),
    galleryQuery,
    client.from('site_content').select('*'),
    giftsQuery,
    client.from('site_settings').select('*'),
    filesQuery,
    client.from('content_attachments').select('*').order('display_order', { ascending: true }),
  ]);

  const firstErr =
    tlRes.error ||
    prRes.error ||
    stRes.error ||
    glRes.error ||
    scRes.error ||
    gfRes.error ||
    ssRes.error ||
    fileRes.error ||
    attachmentRes.error;
  if (firstErr) {
    throw new Error(`Erro ao carregar dados do Supabase: ${firstErr.message}`);
  }

  const timeline = (tlRes.data ?? []) as TimelineMemoryRow[];
  const projects = (prRes.data ?? []) as ProjectRow[];
  const stages = (stRes.data ?? []) as ProjectStageRow[];
  const gallery = (glRes.data ?? []) as GalleryItemRow[];
  const siteContent = (scRes.data ?? []) as SiteContentRow[];
  const gifts = (gfRes.data ?? []) as Gift2027Row[];
  const siteSettings = (ssRes.data ?? []) as SiteSettingRow[];
  const files = (fileRes.data ?? []) as MediaFileRow[];
  const attachments = (attachmentRes.data ?? []) as ContentAttachmentRow[];

  return {
    timeline,
    projects,
    stages,
    gallery,
    siteContent,
    gifts,
    siteSettings,
    files,
    attachments,
    giftData: mapSnapshotToGiftData(
      timeline,
      projects,
      stages,
      gallery,
      siteContent,
      gifts,
      siteSettings,
      files,
      attachments,
      onlyPublished
    ),
  };
}

export async function fetchPublicGiftData(): Promise<GiftData> {
  if (!isSupabaseConfigured || !getSupabaseClient()) {
    return createDefaultGiftData();
  }
  const snapshot = await fetchAllTables(true);
  return snapshot.giftData;
}

export async function fetchAdminSnapshot(): Promise<AdminSnapshot> {
  return fetchAllTables(false);
}

// -----------------------------------------------------------------------------
// Admin CRUD: Timeline
// -----------------------------------------------------------------------------
export async function saveTimelineMemory(
  input: Omit<TimelineMemoryRow, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<TimelineMemoryRow> {
  const client = requireSupabaseClient();
  const payload = {
    title: input.title.trim(),
    description: input.description,
    event_date: input.event_date || null,
    location: input.location.trim(),
    category: input.category,
    format: input.format,
    caption: input.caption,
    media: input.media,
    display_order: input.display_order,
    is_published: input.is_published,
  };

  if (input.id) {
    const { data, error } = await client
      .from('timeline_memories')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as TimelineMemoryRow;
  }

  const { data, error } = await client
    .from('timeline_memories')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as TimelineMemoryRow;
}

async function removeAttachmentsForTarget(targetType: string, targetId: string): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client
    .from('content_attachments')
    .delete()
    .eq('target_type', targetType)
    .eq('target_id', targetId);
  if (error) throw new Error(error.message);
}

export async function deleteTimelineMemory(row: TimelineMemoryRow): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.from('timeline_memories').delete().eq('id', row.id);
  if (error) throw new Error(error.message);
  await removeAttachmentsForTarget('timeline', row.id);

  // Clean up orphaned Storage files
  for (const item of row.media ?? []) {
    await removeStorageFileIfOwned(item.path || item.src, 'memories');
  }
}

export async function updateTimelineOrder(
  updates: Array<{ id: string; display_order: number }>
): Promise<void> {
  const client = requireSupabaseClient();
  await Promise.all(
    updates.map((u) =>
      client
        .from('timeline_memories')
        .update({ display_order: u.display_order })
        .eq('id', u.id)
    )
  );
}

// -----------------------------------------------------------------------------
// Legacy project data is preserved for backup, but is not part of the public presentation.
// -----------------------------------------------------------------------------
export async function updateProjectMeta(
  id: string,
  patch: Pick<ProjectRow, 'title' | 'subtitle' | 'description' | 'content' | 'is_published'>
): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.from('projects').update(patch).eq('id', id);
  if (error) throw new Error(error.message);
}

export async function saveProjectStage(
  input: Omit<ProjectStageRow, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<ProjectStageRow> {
  const client = requireSupabaseClient();
  const firstImage = input.media.find((m) => m.kind === 'image');
  const firstVideo = input.media.find((m) => m.kind === 'video');

  const payload = {
    project_id: input.project_id,
    stage_key: input.stage_key,
    label: input.label.trim(),
    title: input.title.trim(),
    description: input.description,
    stage_date: input.stage_date || null,
    image_path: firstImage?.path || firstImage?.src || input.image_path || '',
    video_path: firstVideo?.path || firstVideo?.src || input.video_path || '',
    media: input.media,
    display_order: input.display_order,
  };

  if (input.id) {
    const { data, error } = await client
      .from('project_stages')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as ProjectStageRow;
  }

  const { data, error } = await client
    .from('project_stages')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as ProjectStageRow;
}

export async function deleteProjectStage(stage: ProjectStageRow): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.from('project_stages').delete().eq('id', stage.id);
  if (error) throw new Error(error.message);
  await removeAttachmentsForTarget('project_stage', stage.id);

  const refs = new Set<string>();
  if (stage.image_path) refs.add(stage.image_path);
  if (stage.video_path) refs.add(stage.video_path);
  for (const m of stage.media ?? []) {
    if (m.path) refs.add(m.path);
    else if (m.src) refs.add(m.src);
  }
  for (const ref of refs) {
    await removeStorageFileIfOwned(ref, 'projects');
  }
}

export async function updateStageOrder(
  updates: Array<{ id: string; display_order: number }>
): Promise<void> {
  const client = requireSupabaseClient();
  await Promise.all(
    updates.map((u) =>
      client
        .from('project_stages')
        .update({ display_order: u.display_order })
        .eq('id', u.id)
    )
  );
}

// -----------------------------------------------------------------------------
// Admin CRUD: Gallery
// -----------------------------------------------------------------------------
export async function saveGalleryItem(
  input: Omit<GalleryItemRow, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<GalleryItemRow> {
  const client = requireSupabaseClient();
  const payload = {
    title: input.title.trim(),
    description: input.description,
    handwritten_note: input.handwritten_note,
    media_path: input.media_path,
    media_type: input.media_type,
    aspect: input.aspect,
    event_date: input.event_date || null,
    display_order: input.display_order,
    is_published: input.is_published,
  };

  if (input.id) {
    const { data, error } = await client
      .from('gallery_items')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as GalleryItemRow;
  }

  const { data, error } = await client
    .from('gallery_items')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as GalleryItemRow;
}

export async function deleteGalleryItem(item: GalleryItemRow): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.from('gallery_items').delete().eq('id', item.id);
  if (error) throw new Error(error.message);
  await removeAttachmentsForTarget('gallery', item.id);
  await removeStorageFileIfOwned(item.media_path, 'gallery');
}

export async function updateGalleryOrder(
  updates: Array<{ id: string; display_order: number }>
): Promise<void> {
  const client = requireSupabaseClient();
  await Promise.all(
    updates.map((u) =>
      client
        .from('gallery_items')
        .update({ display_order: u.display_order })
        .eq('id', u.id)
    )
  );
}

// -----------------------------------------------------------------------------
// Admin CRUD: Site Content, Gifts 2027 & Settings
// -----------------------------------------------------------------------------
export async function upsertSiteContentEntries(
  entries: Array<{ content_key: string; title: string; content: string }>
): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client
    .from('site_content')
    .upsert(entries, { onConflict: 'content_key' });
  if (error) throw new Error(error.message);
}

export async function saveGift2027(
  row: Pick<Gift2027Row, 'id' | 'gift_type' | 'title' | 'message' | 'is_published'>
): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client
    .from('gifts_2027')
    .update({
      gift_type: row.gift_type,
      title: row.title.trim(),
      message: row.message,
      is_published: row.is_published,
    })
    .eq('id', row.id);
  if (error) throw new Error(error.message);
}

export async function upsertSiteSettings(
  entries: Array<{ setting_key: string; setting_value: string }>
): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client
    .from('site_settings')
    .upsert(entries, { onConflict: 'setting_key' });
  if (error) throw new Error(error.message);
}

// -----------------------------------------------------------------------------
// Admin CRUD: reusable file library and content attachments
// -----------------------------------------------------------------------------
export async function saveMediaFile(
  input: Omit<MediaFileRow, 'id' | 'created_at' | 'updated_at'> & { id?: string }
): Promise<MediaFileRow> {
  const client = requireSupabaseClient();
  const payload = {
    bucket: input.bucket,
    storage_path: input.storage_path,
    original_name: input.original_name,
    display_name: input.display_name.trim() || input.original_name,
    category: input.category,
    description: input.description,
    caption: input.caption,
    mime_type: input.mime_type,
    file_ext: input.file_ext,
    size_bytes: input.size_bytes,
    kind: input.kind,
    display_order: input.display_order,
    is_published: input.is_published,
  };
  if (input.id) {
    const { data, error } = await client.from('media_files').update(payload).eq('id', input.id).select('*').single();
    if (error) throw new Error(error.message);
    return data as MediaFileRow;
  }
  const { data, error } = await client.from('media_files').insert(payload).select('*').single();
  if (error) throw new Error(error.message);
  return data as MediaFileRow;
}

export async function deleteMediaFile(row: MediaFileRow): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.from('media_files').delete().eq('id', row.id);
  if (error) throw new Error(error.message);
  await removeStorageFileIfOwned(row.storage_path, row.bucket);
}

export async function updateMediaFileOrder(updates: Array<{ id: string; display_order: number }>): Promise<void> {
  const client = requireSupabaseClient();
  const results = await Promise.all(
    updates.map((update) =>
      client.from('media_files').update({ display_order: update.display_order }).eq('id', update.id)
    )
  );
  const failure = results.find((result) => result.error);
  if (failure?.error) throw new Error(failure.error.message);
}

/**
 * Replaces the set of library files linked to one content target. The target
 * IDs are stable Supabase IDs (or stable keys for letters/chapters), so the
 * same file can be reused in many places without copying the Storage object.
 */
export async function setContentAttachments(
  targetType: string,
  targetId: string,
  fileIds: string[],
  caption = ''
): Promise<void> {
  const client = requireSupabaseClient();
  const desiredIds = Array.from(new Set(fileIds.filter(Boolean)));
  const { data: existing, error: readError } = await client
    .from('content_attachments')
    .select('id,file_id')
    .eq('target_type', targetType)
    .eq('target_id', targetId);
  if (readError) throw new Error(readError.message);

  const rows = (existing ?? []) as Array<{ id: string; file_id: string }>;
  const removed = rows.filter((row) => !desiredIds.includes(row.file_id));
  if (removed.length) {
    const { error } = await client.from('content_attachments').delete().in('id', removed.map((row) => row.id));
    if (error) throw new Error(error.message);
  }

  const payload = desiredIds.map((fileId, displayOrder) => ({
    target_type: targetType,
    target_id: targetId,
    file_id: fileId,
    caption,
    display_order: displayOrder,
  }));
  if (payload.length) {
    const { error } = await client
      .from('content_attachments')
      .upsert(payload, { onConflict: 'target_type,target_id,file_id' });
    if (error) throw new Error(error.message);
  }
}

export async function createGift2027(
  input: Omit<Gift2027Row, 'id' | 'updated_at'>
): Promise<Gift2027Row> {
  const client = requireSupabaseClient();
  const { data, error } = await client
    .from('gifts_2027')
    .insert({
      number_position: input.number_position,
      digit: input.digit,
      label: input.label.trim() || 'Nova mensagem',
      gift_type: input.gift_type,
      title: input.title.trim(),
      message: input.message,
      display_order: input.display_order,
      is_published: input.is_published,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Gift2027Row;
}

export async function deleteGift2027(id: string): Promise<void> {
  const client = requireSupabaseClient();
  const { error } = await client.from('gifts_2027').delete().eq('id', id);
  if (error) throw new Error(error.message);
  await removeAttachmentsForTarget('gift', id);
}

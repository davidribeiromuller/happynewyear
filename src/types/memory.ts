export type AppSection =
  | 'opening'
  | 'opening-letter'
  | 'memories'
  | 'timeline'
  | 'frozen'
  | 'thomas'
  | 'gallery'
  | 'wrapped'
  | 'gifts'
  | 'final-letter';

export type MemoryFormat = 'journal' | 'photo' | 'letter';

/**
 * Media can be previewed inline or offered as a download. Keeping the kind in
 * the data model lets the library reuse the same item in any chapter.
 */
export type MediaKind = 'image' | 'video' | 'audio' | 'document' | 'file';

export interface MediaItem {
  id: string;
  kind: MediaKind;
  src: string; // public URL or a safe data URL
  caption?: string;
  name?: string;
  description?: string;
  mimeType?: string;
  sizeBytes?: number;
  path?: string;
  bucket?: string;
  fileId?: string;
}

export interface ContentAttachment {
  id: string;
  targetType: string;
  targetId: string;
  file: MediaItem;
  caption?: string;
  displayOrder?: number;
}

export interface TimelineEntry {
  id: string;
  date: string; // YYYY-MM-DD between 2026-07-13 and 2026-12-31, or '' for order-only memories
  title: string; // Optional: titleless memories may contain only a description or media
  description: string;
  location?: string;
  category: string;
  format: MemoryFormat;
  caption?: string;
  media: MediaItem[];
  orderIndex?: number;
}

export interface ProjectPhase {
  id: string;
  key: string;
  label: string;
  title: string;
  content: string;
  media: MediaItem[];
}

export interface ProjectRetrospective {
  id: 'frozen' | 'thomas';
  title: string;
  subtitle: string;
  specialMessage: string;
  phases: ProjectPhase[];
  published?: boolean;
}

export interface GalleryItem {
  id: string;
  kind: 'image' | 'video';
  src: string;
  title: string;
  caption: string;
  handwrittenNote: string;
  date: string;
  aspect: 'portrait' | 'landscape' | 'square';
}

export interface WrappedCustomFields {
  favoriteMomentsNote: string;
  importantDatesNote: string;
  specialSongsNote: string;
  definingExperiencesNote: string;
  yearClosingWord: string;
}

export interface GiftDigit {
  id: string;
  digit: string; // '2' | '0' | '2' | '7'
  index: number;
  label: string;
  title: string;
  message: string;
  type: 'Promessa' | 'Desejo' | 'Experiência' | 'Mensagem';
}

export interface MusicConfig {
  title: string;
  artist: string;
  coverSrc: string;
  audioSrc: string; // direct mp3/ogg/wav URL or uploaded audio URL
  youtubeMainId: string;
  youtubeFinalId: string;
}

export interface OpeningConfig {
  headline: string;
  subtitle: string;
  letterTitle: string;
  letterBody: string;
  letterSignature: string;
}

export interface FinalLetterConfig {
  title: string;
  date: string;
  body: string;
  signature: string;
  photoSrc: string;
  photoCaption: string;
}

export interface PresentationConfig {
  chapterOrder: string[];
  published: boolean;
}

export interface GiftData {
  version: number;
  updatedAt: string;
  opening: OpeningConfig;
  timeline: TimelineEntry[];
  frozen: ProjectRetrospective;
  thomas: ProjectRetrospective;
  gallery: GalleryItem[];
  wrapped: WrappedCustomFields;
  gifts: GiftDigit[];
  finalLetter: FinalLetterConfig;
  music: MusicConfig;
  attachments: ContentAttachment[];
  presentation: PresentationConfig;
}

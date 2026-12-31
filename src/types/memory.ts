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

export type MediaKind = 'image' | 'video';

export interface MediaItem {
  id: string;
  kind: MediaKind;
  src: string; // data URL or https/http URL
  caption?: string;
}

export interface TimelineEntry {
  id: string;
  date: string; // YYYY-MM-DD between 2026-07-13 and 2026-12-31
  title: string;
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
}

export interface GalleryItem {
  id: string;
  kind: MediaKind;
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
  audioSrc: string; // direct mp3/ogg/wav URL or uploaded audio data URL
}

export interface OpeningConfig {
  headline: string;
  subtitle: string;
  letterTitle: string;
  letterBody: string;
  letterSignature: string;
  publishedUrl: string;
}

export interface FinalLetterConfig {
  title: string;
  date: string;
  body: string;
  signature: string;
  photoSrc: string;
  photoCaption: string;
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
}

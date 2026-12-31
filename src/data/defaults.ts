import { GiftData, ProjectPhase } from '../types/memory';

export const TIMELINE_START_DATE = '2026-07-13';
export const TIMELINE_END_DATE = '2026-12-31';

export const TIMELINE_MONTHS = [
  { key: '2026-07', label: 'Julho', fullLabel: 'Julho de 2026', note: 'A partir do dia 13' },
  { key: '2026-08', label: 'Agosto', fullLabel: 'Agosto de 2026', note: 'Mês completo' },
  { key: '2026-09', label: 'Setembro', fullLabel: 'Setembro de 2026', note: 'Mês completo' },
  { key: '2026-10', label: 'Outubro', fullLabel: 'Outubro de 2026', note: 'Mês completo' },
  { key: '2026-11', label: 'Novembro', fullLabel: 'Novembro de 2026', note: 'Mês completo' },
  { key: '2026-12', label: 'Dezembro', fullLabel: 'Dezembro de 2026', note: 'Até o dia 31' },
] as const;

export const MEMORY_CATEGORIES = [
  'Momento especial',
  'Projeto juntos',
  'Conversa',
  'Lugar',
  'Celebração',
  'Descoberta',
  'Registro diário',
] as const;

const baseUrl = import.meta.env?.BASE_URL || './';
const assetBase = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;

export const ASSET_BACKGROUNDS = {
  vintagePaper: `${assetBase}src/assets/images/opening_vintage_paper_1798688477256.jpg`,
  ancientTree: `${assetBase}src/assets/images/memories_ancient_tree_1798688477883.jpg`,
  frozenBg: `${assetBase}src/assets/images/frozen_atmospheric_bg_1798688477621.jpg`,
  thomasBg: `${assetBase}src/assets/images/thomas_celebration_bg_1798688477589.jpg`,
} as const;

function galleryAsset(id: string, file: string, aspect: 'portrait' | 'landscape'): GiftData['gallery'][number] {
  return {
    id,
    kind: 'image',
    src: `${assetBase}src/assets/images/${file}`,
    title: '',
    caption: '',
    handwrittenNote: '',
    date: '',
    aspect,
  };
}

function timelinePhoto(
  id: string,
  originalName: string,
  assetName: string,
  date: string,
  orderIndex: number
): GiftData['timeline'][number] {
  const path = `src/assets/images/${assetName}`;
  // Remove only the final extension; all other original filename punctuation is kept.
  const caption = originalName.replace(/\.[^.]+$/, '');
  return {
    id,
    date,
    title: '',
    description: '',
    category: 'Momento especial',
    format: 'photo',
    caption,
    media: [
      {
        id: `${id}-photo`,
        kind: 'image',
        src: `${assetBase}${path}`,
        path,
      },
    ],
    orderIndex,
  };
}

function createFrozenPhases(): ProjectPhase[] {
  return [
    { id: 'fr-1', key: 'apresentacao', label: '01. Apresentação', title: 'Apresentação do projeto', content: '', media: [] },
    { id: 'fr-2', key: 'motivo', label: '02. Motivo', title: 'Motivo de sua criação', content: '', media: [] },
    { id: 'fr-3', key: 'ideias', label: '03. Primeiras ideias', title: 'Primeiras ideias e esboços', content: '', media: [] },
    { id: 'fr-4', key: 'desenvolvimento', label: '04. Desenvolvimento', title: 'Processo de desenvolvimento', content: '', media: [] },
    { id: 'fr-5', key: 'interface', label: '05. Interface', title: 'Evolução da interface', content: '', media: [] },
    { id: 'fr-6', key: 'funcionalidades', label: '06. Funcionalidades', title: 'Funcionalidades criadas', content: '', media: [] },
    { id: 'fr-7', key: 'momentos', label: '07. Momentos', title: 'Momentos importantes', content: '', media: [] },
    { id: 'fr-8', key: 'registros', label: '08. Telas e registros', title: 'Fotografias e capturas de tela', content: '', media: [] },
    { id: 'fr-9', key: 'resultado', label: '09. Resultado final', title: 'Resultado final', content: '', media: [] },
  ];
}

function createThomasPhases(): ProjectPhase[] {
  return [
    { id: 'th-1', key: 'apresentacao', label: '01. Apresentação', title: 'Apresentação do aplicativo', content: '', media: [] },
    { id: 'th-2', key: 'ideia', label: '02. Ideia inicial', title: 'Ideia inicial', content: '', media: [] },
    { id: 'th-3', key: 'objetivo', label: '03. Objetivo', title: 'Objetivo do projeto', content: '', media: [] },
    { id: 'th-4', key: 'desenvolvimento', label: '04. Desenvolvimento', title: 'Desenvolvimento e construção', content: '', media: [] },
    { id: 'th-5', key: 'design', label: '05. Design', title: 'Design e identidade visual', content: '', media: [] },
    { id: 'th-6', key: 'funcionalidades', label: '06. Funcionalidades', title: 'Funcionalidades desenvolvidas', content: '', media: [] },
    { id: 'th-7', key: 'telas', label: '07. Telas', title: 'Telas do aplicativo', content: '', media: [] },
    { id: 'th-8', key: 'registros', label: '08. Registros', title: 'Fotografias e registros', content: '', media: [] },
    { id: 'th-9', key: 'resultado', label: '09. Resultado final', title: 'Resultado final', content: '', media: [] },
  ];
}

export function createDefaultGiftData(): GiftData {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    opening: {
      headline: 'Happy New Year',
      subtitle: '13 de julho de 2026 — 31 de dezembro de 2026',
      letterTitle: 'Happy New Year, My Love!',
      letterBody:
        "The war is over, isn't it?\n\nMuito obrigado por tudo esse ano, acho que não existem palavras que descrevam o quanto você adicionou depois de entrar na minha vida, desafios foram mais fáceis de se passar, sorrisos mais frequentes, talvez um soninho a mais, mas não me arrependo de nada. Espero que goste.",
      letterSignature: 'Com amor, yours.',
    },
    timeline: [
      timelinePhoto('timeline-01', 'primeiro cafuné.jpeg', 'timeline-01.jpeg', '', 0),
      timelinePhoto('timeline-02', 'Agora first date.jpeg', 'timeline-02.jpeg', '', 1),
      timelinePhoto('timeline-03', 'AMOOOO.jpeg', 'timeline-03.jpeg', '', 2),
      timelinePhoto('timeline-04', 'Connected minds.jpeg', 'timeline-04.jpeg', '', 3),
      timelinePhoto('timeline-05', 'David Colado.jpeg', 'timeline-05.jpeg', '', 4),
      timelinePhoto('timeline-06', 'Dez12.jpeg', 'timeline-06.jpeg', '2026-12-12', 5),
      timelinePhoto('timeline-07', 'Futura Adotada.jpeg', 'timeline-07.jpeg', '', 6),
      timelinePhoto('timeline-08', 'Gabriela Colada.jpeg', 'timeline-08.jpeg', '', 7),
      timelinePhoto('timeline-09', 'julho13.jpeg', 'timeline-09.jpeg', '2026-07-13', 8),
      timelinePhoto('timeline-10', 'Kinda first date.jpeg', 'timeline-10.jpeg', '', 9),
      timelinePhoto('timeline-11', 'LINDONA.jpeg', 'timeline-11.jpeg', '', 10),
      timelinePhoto('timeline-12', 'Mandrakes.jpeg', 'timeline-12.jpeg', '', 11),
      timelinePhoto('timeline-13', 'Não gritaremos.jpeg', 'timeline-13.jpeg', '', 12),
      timelinePhoto('timeline-14', 'Nem a MO.jpeg', 'timeline-14.jpeg', '', 13),
      timelinePhoto('timeline-15', 'Ogro, não. CICLOPE.jpeg', 'timeline-15.jpeg', '', 14),
      timelinePhoto('timeline-16', 'out13.jpeg', 'timeline-16.jpeg', '2026-10-13', 15),
      timelinePhoto('timeline-17', 'papai NOEL.jpeg', 'timeline-17.jpeg', '', 16),
      timelinePhoto('timeline-18', 'Para todos os garotos que amei, é rui...jpeg', 'timeline-18.jpeg', '', 17),
      timelinePhoto('timeline-19', 'Presentesss.jpeg', 'timeline-19.jpeg', '', 18),
      timelinePhoto('timeline-20', 'Primeiro buquê.jpeg', 'timeline-20.jpeg', '', 19),
    ],
    frozen: {
      id: 'frozen',
      title: 'THE FROZEN PROJECT',
      subtitle: 'Retrospectiva do aplicativo Frozen — da primeira ideia à forma final.',
      specialMessage: '',
      phases: createFrozenPhases(),
      published: false,
    },
    thomas: {
      id: 'thomas',
      title: "THOMAS' BIRTHDAY PROJECT",
      subtitle: 'Retrospectiva do aplicativo criado para o aniversário do Thomas.',
      specialMessage: '',
      phases: createThomasPhases(),
      published: false,
    },
    gallery: [
      galleryAsset('gallery-family', 'futura_familia.jpeg', 'portrait'),
      galleryAsset('gallery-first-dance', 'primeira_danca.jpeg', 'portrait'),
      galleryAsset('gallery-selfie', 'selfie.jpeg', 'landscape'),
      galleryAsset('gallery-graduation', 'formatura.jpeg', 'portrait'),
      galleryAsset('gallery-bouquet', 'apaixonados.jpeg', 'portrait'),
      galleryAsset('gallery-gifts', 'presentes.jpeg', 'portrait'),
      galleryAsset('gallery-graduation-kiss', 'beijo_formatura.jpeg', 'portrait'),
    ],
    wrapped: {
      favoriteMomentsNote: '',
      importantDatesNote: '',
      specialSongsNote: '',
      definingExperiencesNote: '',
      yearClosingWord: '',
    },
    gifts: [
      {
        id: 'gift-0',
        digit: '2',
        index: 0,
        label: 'Primeiro número',
        title: 'Uma promessa para 2027',
        message: 'te amar, te respeitar, te conhecer mais, te entender e muito mais',
        type: 'Promessa',
      },
      {
        id: 'gift-1',
        digit: '0',
        index: 1,
        label: 'Segundo número',
        title: 'Um desejo para nós',
        message: 'Ser seu, e nós sermos de Cristo',
        type: 'Desejo',
      },
      {
        id: 'gift-2',
        digit: '2',
        index: 2,
        label: 'Terceiro número',
        title: 'Uma experiência que queremos viver',
        message: 'Experimentar cada vez do amor que cresce todos os dias entre nós dois.',
        type: 'Experiência',
      },
      {
        id: 'gift-3',
        digit: '7',
        index: 3,
        label: 'Quarto número',
        title: 'Uma mensagem guardada para 2027',
        message: 'Rir, chorar, celebrar, enfrentar dificuldades, ficar juntos, conversar, nos entendermos, nos perfeccionar, crescer espiritualmente e pessoalmente, mas tudo juntos!!',
        type: 'Mensagem',
      },
    ],
    finalLetter: {
      title: 'Happy New Year, My Love!',
      date: '31 de dezembro de 2026',
      body:
        'Foram muitos desafios, dias difíceis que muitas vezes só esperávamos acabar, mas vendo agora, tudo isso foi para nosso próprio aprendizado e construção, cada um deles mudou algo em nós, seja mentalmente ou no nosso espírito. Deus agiu de maneiras incríveis nas nossas vidas, na vida do seu tio, em situations inesperadas, até mesmo na maneira que nos conhecemos (muito obrigado 🙌🏼).',
      signature: 'Espero que tenha gostado. Eu te amo, como ALL **fire*"*',
      photoSrc: '',
      photoCaption: '',
    },
    music: {
      title: '',
      artist: '',
      coverSrc: '',
      audioSrc: '',
      youtubeMainId: '6HvJnBpplPc',
      youtubeFinalId: 'Sj8Tug54Hts',
    },
    attachments: [],
    presentation: {
      chapterOrder: ['opening', 'memories', 'gifts', 'final'],
      published: true,
    },
  };
}

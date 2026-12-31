import React from 'react';
import { ArrowRight, BookOpen, Calendar, Gift, Images, Snowflake } from 'lucide-react';
import { ASSET_BACKGROUNDS } from '../data/defaults';
import { AppSection, GiftData } from '../types/memory';

interface MemoriesHubProps {
  data: GiftData;
  onNavigate: (section: AppSection) => void;
}

export function MemoriesHub({ data, onNavigate }: MemoriesHubProps) {
  const frozenFilled = data.frozen.phases.filter(
    (p) => p.content.trim().length > 0 || p.media.length > 0
  ).length;
  const thomasFilled = data.thomas.phases.filter(
    (p) => p.content.trim().length > 0 || p.media.length > 0
  ).length;

  const chapters: {
    id: AppSection;
    index: string;
    title: string;
    subtitle: string;
    meta: string;
    icon: React.ComponentType<{ className?: string }>;
    accentClass: string;
  }[] = [
    {
      id: 'timeline',
      index: '01',
      title: 'Nossa Linha do Tempo',
      subtitle:
        'Um percurso cronológico de 13 de julho a 31 de dezembro de 2026, com páginas de diário, fotografias e cartas.',
      meta:
        data.timeline.length === 0
          ? 'Pronta para receber registros'
          : `${data.timeline.length} ${data.timeline.length === 1 ? 'lembrança registrada' : 'lembranças registradas'}`,
      icon: Calendar,
      accentClass: 'hover:border-[#D49651]/70',
    },
    {
      id: 'frozen',
      index: '02',
      title: 'THE FROZEN PROJECT',
      subtitle:
        'A história e a evolução do aplicativo Frozen, desde as primeiras ideias até a forma final.',
      meta: `${frozenFilled} de ${data.frozen.phases.length} etapas preenchidas`,
      icon: Snowflake,
      accentClass: 'hover:border-[#8BA8AD]/70',
    },
    {
      id: 'thomas',
      index: '03',
      title: "THOMAS' BIRTHDAY PROJECT",
      subtitle:
        'A retrospectiva do aplicativo desenvolvido para o aniversário do Thomas, com telas e registros.',
      meta: `${thomasFilled} de ${data.thomas.phases.length} etapas preenchidas`,
      icon: Gift,
      accentClass: 'hover:border-[#F2CB91]/70',
    },
    {
      id: 'gallery',
      index: '04',
      title: 'HIGHLIGHTS — Nossa Galeria',
      subtitle:
        'Uma composição editorial com fotografias impressas, notas manuscritas, datas e vídeos.',
      meta:
        data.gallery.length === 0
          ? 'Espaço reservado para suas mídias'
          : `${data.gallery.length} ${data.gallery.length === 1 ? 'registro na galeria' : 'registros na galeria'}`,
      icon: Images,
      accentClass: 'hover:border-[#D49651]/70',
    },
  ];

  return (
    <section className="relative min-h-[calc(100vh-3.5rem)] w-full overflow-hidden bg-[#201B0D] pb-24 text-[#FCF8EF] md:pb-16">
      {/* Golden-hour ancient tree full-bleed atmospheric backdrop */}
      <div className="relative w-full overflow-hidden border-b border-[#D49651]/20">
        <img
          src={ASSET_BACKGROUNDS.ancientTree}
          alt="Árvore antiga iluminada pelo sol dourado ao entardecer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-b from-[#201B0D]/65 via-[#393313]/55 to-[#201B0D]"
        />

        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
          <p className="font-mono text-xs uppercase tracking-[0.26em] text-[#F2CB91]">
            13 de julho — 31 de dezembro de 2026
          </p>
          <h1 className="mt-4 max-w-3xl font-serif text-4xl font-medium leading-[1.1] tracking-tight text-[#FCF8EF] sm:text-6xl">
            MEMORIES
            <span className="mt-1 block italic text-[#F2CB91]">
              A little piece of our story
            </span>
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#FCF8EF]/85 sm:text-lg">
            Um diário digital inspirado na luz dourada do entardecer. Escolha um
            capítulo abaixo para revisitar momentos, projetos e imagens guardadas
            com calma.
          </p>
        </div>
      </div>

      {/* Four independent chapter portals */}
      <div className="relative mx-auto max-w-6xl px-4 pt-12 sm:px-6 sm:pt-16">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {chapters.map((chapter) => {
            const Icon = chapter.icon;
            return (
              <button
                key={chapter.id}
                type="button"
                onClick={() => onNavigate(chapter.id)}
                className={`group flex flex-col justify-between rounded-2xl border border-[#825D0D]/40 bg-[#393313]/45 p-7 text-left backdrop-blur-sm transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#57460D]/45 sm:p-9 ${chapter.accentClass}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-4 border-b border-[#D49651]/20 pb-4">
                    <span className="font-mono text-xs tracking-[0.2em] text-[#D49651]">
                      Capítulo {chapter.index}
                    </span>
                    <Icon className="h-5 w-5 text-[#F2CB91]/85" />
                  </div>

                  <h2 className="mt-6 font-serif text-2xl font-medium leading-tight text-[#FCF8EF] sm:text-3xl">
                    {chapter.title}
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-[#FCF8EF]/80 sm:text-[15px]">
                    {chapter.subtitle}
                  </p>
                </div>

                <div className="mt-8 flex items-center justify-between gap-3 pt-4 text-xs">
                  <span className="font-mono text-[#F2CB91]/90 tabular-nums">
                    {chapter.meta}
                  </span>
                  <span className="flex items-center gap-1.5 font-medium text-[#FCF8EF] transition-transform group-hover:translate-x-1">
                    <span>Explorar</span>
                    <ArrowRight className="h-4 w-4 text-[#D49651]" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Next narrative step */}
        <div className="mt-14 flex flex-col items-start justify-between gap-5 border-t border-[#D49651]/20 pt-8 sm:flex-row sm:items-center">
          <div className="flex items-center gap-3 text-sm text-[#FCF8EF]/80">
            <BookOpen className="h-4 w-4 shrink-0 text-[#D49651]" />
            <span>
              Quando terminar de explorar as memórias, siga para a retrospectiva
              geral do ano.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('wrapped')}
            className="flex min-h-[46px] shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-[#D49651] px-6 py-2.5 text-sm font-medium text-[#201B0D] transition-colors hover:bg-[#F2CB91]"
          >
            <span>Ir para Wrapped 2026</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
}

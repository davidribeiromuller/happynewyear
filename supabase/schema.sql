-- =============================================================================
-- HAPPY NEW YEAR 2027 — SUPABASE POSTGRESQL SCHEMA, RLS & STORAGE
-- Execute este script completo no SQL Editor do seu projeto Supabase.
-- =============================================================================

-- Extensão para geração de UUID
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- -----------------------------------------------------------------------------
-- 1. FUNÇÃO DE AUTORIZAÇÃO ADMINISTRATIVA CONFIÁVEL
-- Lê EXCLUSIVAMENTE app_metadata.role (editável apenas via ambiente seguro /
-- service_role / painel do Supabase). Nunca utiliza user_metadata.
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin',
    false
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- -----------------------------------------------------------------------------
-- 2. TRIGGER GENÉRICO PARA updated_at
-- -----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = timezone('utc', now());
  RETURN NEW;
END;
$$;

-- -----------------------------------------------------------------------------
-- 3. TABELAS
-- -----------------------------------------------------------------------------

-- 3.1 timeline_memories
CREATE TABLE IF NOT EXISTS public.timeline_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  event_date DATE NULL CHECK (event_date IS NULL OR (event_date >= DATE '2026-07-13' AND event_date <= DATE '2026-12-31')),
  location TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Momento especial',
  format TEXT NOT NULL DEFAULT 'journal' CHECK (format IN ('journal', 'photo', 'letter')),
  caption TEXT NOT NULL DEFAULT '',
  media JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_timeline_memories_date_order
  ON public.timeline_memories (event_date ASC, display_order ASC);

-- 3.2 projects (frozen e thomas-birthday)
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 3.3 project_stages
CREATE TABLE IF NOT EXISTS public.project_stages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  stage_key TEXT NOT NULL DEFAULT '',
  label TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  stage_date DATE NULL,
  image_path TEXT NOT NULL DEFAULT '',
  video_path TEXT NOT NULL DEFAULT '',
  media JSONB NOT NULL DEFAULT '[]'::jsonb,
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_project_stages_project_order
  ON public.project_stages (project_id, display_order ASC);

-- 3.4 gallery_items
CREATE TABLE IF NOT EXISTS public.gallery_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  handwritten_note TEXT NOT NULL DEFAULT '',
  media_path TEXT NOT NULL,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  aspect TEXT NOT NULL DEFAULT 'portrait' CHECK (aspect IN ('portrait', 'landscape', 'square')),
  event_date DATE NULL,
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS idx_gallery_items_order
  ON public.gallery_items (display_order ASC, created_at ASC);

-- 3.5 site_content
CREATE TABLE IF NOT EXISTS public.site_content (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  content_key TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- 3.6 gifts_2027
CREATE TABLE IF NOT EXISTS public.gifts_2027 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  number_position INTEGER NOT NULL UNIQUE,
  digit TEXT NOT NULL,
  label TEXT NOT NULL DEFAULT '',
  gift_type TEXT NOT NULL DEFAULT 'Mensagem' CHECK (gift_type IN ('Promessa', 'Desejo', 'Experiência', 'Mensagem')),
  title TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Compatibilidade com bancos criados antes da publicação individual das mensagens.
ALTER TABLE public.gifts_2027 ADD COLUMN IF NOT EXISTS is_published BOOLEAN NOT NULL DEFAULT true;

-- 3.7 site_settings (NUNCA armazenar segredos ou credenciais aqui)
CREATE TABLE IF NOT EXISTS public.site_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key TEXT NOT NULL UNIQUE,
  setting_value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now())
);

-- Triggers de updated_at
DROP TRIGGER IF EXISTS trg_timeline_memories_updated ON public.timeline_memories;
CREATE TRIGGER trg_timeline_memories_updated
  BEFORE UPDATE ON public.timeline_memories
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_projects_updated ON public.projects;
CREATE TRIGGER trg_projects_updated
  BEFORE UPDATE ON public.projects
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_project_stages_updated ON public.project_stages;
CREATE TRIGGER trg_project_stages_updated
  BEFORE UPDATE ON public.project_stages
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_gallery_items_updated ON public.gallery_items;
CREATE TRIGGER trg_gallery_items_updated
  BEFORE UPDATE ON public.gallery_items
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_site_content_updated ON public.site_content;
CREATE TRIGGER trg_site_content_updated
  BEFORE UPDATE ON public.site_content
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_gifts_2027_updated ON public.gifts_2027;
CREATE TRIGGER trg_gifts_2027_updated
  BEFORE UPDATE ON public.gifts_2027
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_site_settings_updated ON public.site_settings;
CREATE TRIGGER trg_site_settings_updated
  BEFORE UPDATE ON public.site_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- -----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY (RLS) EM TODAS AS TABELAS
-- -----------------------------------------------------------------------------
ALTER TABLE public.timeline_memories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_stages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_content ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gifts_2027 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;

-- Permissões explícitas de tabela
REVOKE ALL ON public.timeline_memories, public.projects, public.project_stages,
  public.gallery_items, public.site_content, public.gifts_2027, public.site_settings
  FROM anon, authenticated;

GRANT SELECT ON public.timeline_memories, public.projects, public.project_stages,
  public.gallery_items, public.site_content, public.gifts_2027, public.site_settings
  TO anon, authenticated;

GRANT INSERT, UPDATE, DELETE ON public.timeline_memories, public.projects, public.project_stages,
  public.gallery_items, public.site_content, public.gifts_2027, public.site_settings
  TO authenticated;

-- timeline_memories policies
DROP POLICY IF EXISTS "timeline_public_read" ON public.timeline_memories;
CREATE POLICY "timeline_public_read" ON public.timeline_memories
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "timeline_admin_insert" ON public.timeline_memories;
CREATE POLICY "timeline_admin_insert" ON public.timeline_memories
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "timeline_admin_update" ON public.timeline_memories;
CREATE POLICY "timeline_admin_update" ON public.timeline_memories
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "timeline_admin_delete" ON public.timeline_memories;
CREATE POLICY "timeline_admin_delete" ON public.timeline_memories
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- projects policies
DROP POLICY IF EXISTS "projects_public_read" ON public.projects;
CREATE POLICY "projects_public_read" ON public.projects
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "projects_admin_insert" ON public.projects;
CREATE POLICY "projects_admin_insert" ON public.projects
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "projects_admin_update" ON public.projects;
CREATE POLICY "projects_admin_update" ON public.projects
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "projects_admin_delete" ON public.projects;
CREATE POLICY "projects_admin_delete" ON public.projects
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- project_stages policies
DROP POLICY IF EXISTS "project_stages_public_read" ON public.project_stages;
CREATE POLICY "project_stages_public_read" ON public.project_stages
  FOR SELECT TO anon, authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = project_stages.project_id AND p.is_published = true
    )
  );

DROP POLICY IF EXISTS "project_stages_admin_insert" ON public.project_stages;
CREATE POLICY "project_stages_admin_insert" ON public.project_stages
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_stages_admin_update" ON public.project_stages;
CREATE POLICY "project_stages_admin_update" ON public.project_stages
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "project_stages_admin_delete" ON public.project_stages;
CREATE POLICY "project_stages_admin_delete" ON public.project_stages
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- gallery_items policies
DROP POLICY IF EXISTS "gallery_public_read" ON public.gallery_items;
CREATE POLICY "gallery_public_read" ON public.gallery_items
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "gallery_admin_insert" ON public.gallery_items;
CREATE POLICY "gallery_admin_insert" ON public.gallery_items
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "gallery_admin_update" ON public.gallery_items;
CREATE POLICY "gallery_admin_update" ON public.gallery_items
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "gallery_admin_delete" ON public.gallery_items;
CREATE POLICY "gallery_admin_delete" ON public.gallery_items
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- site_content policies
DROP POLICY IF EXISTS "site_content_public_read" ON public.site_content;
CREATE POLICY "site_content_public_read" ON public.site_content
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "site_content_admin_insert" ON public.site_content;
CREATE POLICY "site_content_admin_insert" ON public.site_content
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "site_content_admin_update" ON public.site_content;
CREATE POLICY "site_content_admin_update" ON public.site_content
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "site_content_admin_delete" ON public.site_content;
CREATE POLICY "site_content_admin_delete" ON public.site_content
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- gifts_2027 policies
DROP POLICY IF EXISTS "gifts_public_read" ON public.gifts_2027;
CREATE POLICY "gifts_public_read" ON public.gifts_2027
  FOR SELECT TO anon, authenticated
  USING (is_published = true OR public.is_admin());

DROP POLICY IF EXISTS "gifts_admin_insert" ON public.gifts_2027;
CREATE POLICY "gifts_admin_insert" ON public.gifts_2027
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "gifts_admin_update" ON public.gifts_2027;
CREATE POLICY "gifts_admin_update" ON public.gifts_2027
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "gifts_admin_delete" ON public.gifts_2027;
CREATE POLICY "gifts_admin_delete" ON public.gifts_2027
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- site_settings policies
DROP POLICY IF EXISTS "site_settings_public_read" ON public.site_settings;
CREATE POLICY "site_settings_public_read" ON public.site_settings
  FOR SELECT TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "site_settings_admin_insert" ON public.site_settings;
CREATE POLICY "site_settings_admin_insert" ON public.site_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "site_settings_admin_update" ON public.site_settings;
CREATE POLICY "site_settings_admin_update" ON public.site_settings
  FOR UPDATE TO authenticated
  USING (public.is_admin()) WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "site_settings_admin_delete" ON public.site_settings;
CREATE POLICY "site_settings_admin_delete" ON public.site_settings
  FOR DELETE TO authenticated
  USING (public.is_admin());

-- -----------------------------------------------------------------------------
-- 5. SUPABASE STORAGE — BUCKETS E POLÍTICAS
-- -----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('memories', 'memories', true),
  ('projects', 'projects', true),
  ('gallery', 'gallery', true),
  ('decorations', 'decorations', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

-- Leitura pública apenas para visualização dos arquivos dos buckets públicos
DROP POLICY IF EXISTS "storage_public_read_buckets" ON storage.objects;
CREATE POLICY "storage_public_read_buckets" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('memories', 'projects', 'gallery', 'decorations'));

-- Upload, substituição e exclusão restritos ao administrador verificado
DROP POLICY IF EXISTS "storage_admin_insert_buckets" ON storage.objects;
CREATE POLICY "storage_admin_insert_buckets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_admin()
    AND bucket_id IN ('memories', 'projects', 'gallery', 'decorations')
  );

DROP POLICY IF EXISTS "storage_admin_update_buckets" ON storage.objects;
CREATE POLICY "storage_admin_update_buckets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    public.is_admin()
    AND bucket_id IN ('memories', 'projects', 'gallery', 'decorations')
  )
  WITH CHECK (
    public.is_admin()
    AND bucket_id IN ('memories', 'projects', 'gallery', 'decorations')
  );

DROP POLICY IF EXISTS "storage_admin_delete_buckets" ON storage.objects;
CREATE POLICY "storage_admin_delete_buckets" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    public.is_admin()
    AND bucket_id IN ('memories', 'projects', 'gallery', 'decorations')
  );

-- -----------------------------------------------------------------------------
-- 6. REALTIME (Sincronização automática opcional para visitantes conectados)
-- -----------------------------------------------------------------------------
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'timeline_memories',
    'projects',
    'project_stages',
    'gallery_items',
    'site_content',
    'gifts_2027',
    'site_settings'
  ]
  LOOP
    IF NOT EXISTS (
      SELECT 1
      FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime'
        AND schemaname = 'public'
        AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

-- -----------------------------------------------------------------------------
-- 7. DADOS INICIAIS NEUTROS (SEM CONTEÚDO FICTÍCIO)
-- -----------------------------------------------------------------------------

-- Projetos iniciais: frozen e thomas-birthday
INSERT INTO public.projects (slug, title, subtitle, description, content, display_order, is_published)
VALUES
  (
    'frozen',
    'THE FROZEN PROJECT',
    'Retrospectiva do aplicativo Frozen — da primeira ideia à forma final.',
    '',
    '',
    0,
    false
  ),
  (
    'thomas-birthday',
    'THOMAS'' BIRTHDAY PROJECT',
    'Retrospectiva do aplicativo criado para o aniversário do Thomas.',
    '',
    '',
    1,
    false
  )
ON CONFLICT (slug) DO NOTHING;

-- Etapas iniciais vazias (editáveis no painel /admin) para Frozen
INSERT INTO public.project_stages (project_id, stage_key, label, title, description, display_order)
SELECT p.id, s.stage_key, s.label, s.title, '', s.display_order
FROM public.projects p
CROSS JOIN (VALUES
  ('apresentacao', '01. Apresentação', 'Apresentação do projeto', 0),
  ('motivo', '02. Motivo', 'Motivo de sua criação', 1),
  ('ideias', '03. Primeiras ideias', 'Primeiras ideias e esboços', 2),
  ('desenvolvimento', '04. Desenvolvimento', 'Processo de desenvolvimento', 3),
  ('interface', '05. Interface', 'Evolução da interface', 4),
  ('funcionalidades', '06. Funcionalidades', 'Funcionalidades criadas', 5),
  ('momentos', '07. Momentos', 'Momentos importantes', 6),
  ('registros', '08. Telas e registros', 'Fotografias e capturas de tela', 7),
  ('resultado', '09. Resultado final', 'Resultado final', 8)
) AS s(stage_key, label, title, display_order)
WHERE p.slug = 'frozen'
  AND NOT EXISTS (
    SELECT 1 FROM public.project_stages ps WHERE ps.project_id = p.id
  );

-- Etapas iniciais vazias (editáveis no painel /admin) para Thomas
INSERT INTO public.project_stages (project_id, stage_key, label, title, description, display_order)
SELECT p.id, s.stage_key, s.label, s.title, '', s.display_order
FROM public.projects p
CROSS JOIN (VALUES
  ('apresentacao', '01. Apresentação', 'Apresentação do aplicativo', 0),
  ('ideia', '02. Ideia inicial', 'Ideia inicial', 1),
  ('objetivo', '03. Objetivo', 'Objetivo do projeto', 2),
  ('desenvolvimento', '04. Desenvolvimento', 'Desenvolvimento e construção', 3),
  ('design', '05. Design', 'Design e identidade visual', 4),
  ('funcionalidades', '06. Funcionalidades', 'Funcionalidades desenvolvidas', 5),
  ('telas', '07. Telas', 'Telas do aplicativo', 6),
  ('registros', '08. Registros', 'Fotografias e registros', 7),
  ('resultado', '09. Resultado final', 'Resultado final', 8)
) AS s(stage_key, label, title, display_order)
WHERE p.slug = 'thomas-birthday'
  AND NOT EXISTS (
    SELECT 1 FROM public.project_stages ps WHERE ps.project_id = p.id
  );

-- Presentes 2027 (números 2, 0, 2, 7)
INSERT INTO public.gifts_2027 (number_position, digit, label, gift_type, title, message, display_order)
VALUES
  (0, '2', 'Primeiro número', 'Promessa', 'Uma promessa para 2027', '', 0),
  (1, '0', 'Segundo número', 'Desejo', 'Um desejo para nós', '', 1),
  (2, '2', 'Terceiro número', 'Experiência', 'Uma experiência que queremos viver', '', 2),
  (3, '7', 'Quarto número', 'Mensagem', 'Uma mensagem guardada para 2027', '', 3)
ON CONFLICT (number_position) DO NOTHING;

-- Fotos reais da galeria, em uma ordem mista fixa e sem legendas ou datas.
-- Os caminhos apontam para assets versionados; uploads novos continuam no bucket gallery.
INSERT INTO public.gallery_items
  (title, description, handwritten_note, media_path, media_type, aspect, event_date, display_order, is_published)
SELECT v.title, v.description, v.handwritten_note, v.media_path, v.media_type, v.aspect, NULL, v.display_order, true
FROM (VALUES
  ('', '', '', 'src/assets/images/futura_familia.jpeg', 'image', 'portrait', 0),
  ('', '', '', 'src/assets/images/primeira_danca.jpeg', 'image', 'portrait', 1),
  ('', '', '', 'src/assets/images/selfie.jpeg', 'image', 'landscape', 2),
  ('', '', '', 'src/assets/images/formatura.jpeg', 'image', 'portrait', 3),
  ('', '', '', 'src/assets/images/apaixonados.jpeg', 'image', 'portrait', 4),
  ('', '', '', 'src/assets/images/presentes.jpeg', 'image', 'portrait', 5),
  ('', '', '', 'src/assets/images/beijo_formatura.jpeg', 'image', 'portrait', 6)
) AS v(title, description, handwritten_note, media_path, media_type, aspect, display_order)
WHERE NOT EXISTS (SELECT 1 FROM public.gallery_items);

-- Textos editáveis (site_content)
INSERT INTO public.site_content (content_key, title, content)
VALUES
  ('opening_headline', 'Título da tela inicial', 'Happy New Year'),
  ('opening_subtitle', 'Subtítulo da tela inicial', '13 de julho de 2026 — 31 de dezembro de 2026'),
  ('opening_letter_title', 'Título da carta inicial', 'Happy New Year, My Love!'),
  ('opening_letter_body', 'Texto da carta inicial', E'The war is over, isn''t it?\n\nMuito obrigado por tudo esse ano, acho que não existem palavras que descrevam o quanto você adicionou depois de entrar na minha vida, desafios foram mais fáceis de se passar, sorrisos mais frequentes, talvez um soninho a mais, mas não me arrependo de nada. Espero que goste.'),
  ('opening_letter_signature', 'Assinatura da carta inicial', 'Com amor, yours.'),
  ('final_letter_title', 'Título da carta final', 'Happy New Year, My Love!'),
  ('final_letter_date', 'Data da carta final', '31 de dezembro de 2026'),
  ('final_letter_body', 'Texto da carta final', 'Foram muitos desafios, dias difíceis que muitas vezes só esperávamos acabar, mas vendo agora, tudo isso foi para nosso próprio aprendizado e construção, cada um deles mudou algo em nós, seja mentalmente ou no nosso espírito. Deus agiu de maneiras incríveis nas nossas vidas, na vida do seu tio, em situations inesperadas, até mesmo na maneira que nos conhecemos (muito obrigado 🙌🏼).'),
  ('final_letter_signature', 'Assinatura da carta final', 'Espero que tenha gostado. Eu te amo, como ALL **fire*"*'),
  ('final_letter_photo_path', 'Foto da carta final', ''),
  ('final_letter_photo_caption', 'Legenda da foto da carta final', ''),
  ('wrapped_favorite_moments', 'Momentos favoritos (Wrapped)', ''),
  ('wrapped_important_dates', 'Datas importantes (Wrapped)', ''),
  ('wrapped_special_songs', 'Músicas especiais (Wrapped)', ''),
  ('wrapped_defining_experiences', 'Experiências marcantes (Wrapped)', ''),
  ('wrapped_closing_word', 'Palavra final do ano (Wrapped)', '')
ON CONFLICT (content_key) DO NOTHING;

-- Configurações públicas (site_settings)
INSERT INTO public.site_settings (setting_key, setting_value)
VALUES
  ('experience_name', 'Happy New Year 2027'),
  ('music_youtube_id', '6HvJnBpplPc'),
  ('final_music_youtube_id', 'Sj8Tug54Hts'),
  ('music_title', ''),
  ('music_artist', ''),
  ('music_cover_path', ''),
  ('music_audio_path', '')
ON CONFLICT (setting_key) DO NOTHING;

-- Permitir mensagens נוספות de 2027 além das quatro números iniciais.
ALTER TABLE public.gifts_2027 DROP CONSTRAINT IF EXISTS gifts_2027_number_position_check;
ALTER TABLE public.gifts_2027 DROP CONSTRAINT IF EXISTS gifts_2027_digit_check;

-- -----------------------------------------------------------------------------
-- 8. BIBLIOTECA DE ARQUIVOS E ANEXOS REUTILIZÁVEIS
-- Execute este bloco depois das seções anteriores (ou use-o como migration).
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.media_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bucket TEXT NOT NULL CHECK (bucket IN ('memories', 'projects', 'gallery', 'decorations', 'library')),
  storage_path TEXT NOT NULL,
  original_name TEXT NOT NULL DEFAULT '',
  display_name TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'Outros',
  description TEXT NOT NULL DEFAULT '',
  caption TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT 'application/octet-stream',
  file_ext TEXT NOT NULL DEFAULT 'bin',
  size_bytes BIGINT NOT NULL DEFAULT 0 CHECK (size_bytes >= 0),
  kind TEXT NOT NULL DEFAULT 'file' CHECK (kind IN ('image', 'video', 'audio', 'document', 'file')),
  display_order INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (bucket, storage_path)
);

CREATE INDEX IF NOT EXISTS idx_media_files_category_order
  ON public.media_files (category, display_order, created_at);

CREATE TABLE IF NOT EXISTS public.content_attachments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  file_id UUID NOT NULL REFERENCES public.media_files(id) ON DELETE CASCADE,
  caption TEXT NOT NULL DEFAULT '',
  display_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc', now()),
  UNIQUE (target_type, target_id, file_id)
);

CREATE INDEX IF NOT EXISTS idx_content_attachments_target
  ON public.content_attachments (target_type, target_id, display_order);
CREATE INDEX IF NOT EXISTS idx_content_attachments_file
  ON public.content_attachments (file_id);

DROP TRIGGER IF EXISTS trg_media_files_updated ON public.media_files;
CREATE TRIGGER trg_media_files_updated
  BEFORE UPDATE ON public.media_files
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.media_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.content_attachments ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.media_files, public.content_attachments FROM anon, authenticated;
GRANT SELECT ON public.media_files, public.content_attachments TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.media_files, public.content_attachments TO authenticated;

-- A publication check for a reusable file must consider its destination, not
-- just the file flag. These definer functions avoid RLS recursion between the
-- media_files and content_attachments policies while exposing only booleans.
CREATE OR REPLACE FUNCTION public.attachment_target_is_visible(
  attachment_target_type TEXT,
  attachment_target_id TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE attachment_target_type
    WHEN 'timeline' THEN EXISTS (
      SELECT 1 FROM public.timeline_memories t
      WHERE t.id::text = attachment_target_id AND t.is_published = true
    )
    WHEN 'gallery' THEN EXISTS (
      SELECT 1 FROM public.gallery_items g
      WHERE g.id::text = attachment_target_id AND g.is_published = true
    )
    WHEN 'gift' THEN EXISTS (
      SELECT 1 FROM public.gifts_2027 g
      WHERE g.id::text = attachment_target_id AND g.is_published = true
    )
    WHEN 'project' THEN EXISTS (
      SELECT 1 FROM public.projects p
      WHERE (p.slug = attachment_target_id OR p.id::text = attachment_target_id)
        AND p.is_published = true
    )
    WHEN 'project_stage' THEN EXISTS (
      SELECT 1 FROM public.project_stages s
      JOIN public.projects p ON p.id = s.project_id
      WHERE s.id::text = attachment_target_id AND p.is_published = true
    )
    WHEN 'chapter' THEN (
      attachment_target_id IN ('opening', 'memories', 'wrapped', 'gifts', 'final')
      AND COALESCE((
        SELECT s.setting_value FROM public.site_settings s
        WHERE s.setting_key = 'presentation_published'
      ), 'true') <> 'false'
    )
    WHEN 'opening_letter' THEN COALESCE((
      SELECT s.setting_value FROM public.site_settings s
      WHERE s.setting_key = 'presentation_published'
    ), 'true') <> 'false'
    WHEN 'final_letter' THEN COALESCE((
      SELECT s.setting_value FROM public.site_settings s
      WHERE s.setting_key = 'presentation_published'
    ), 'true') <> 'false'
    WHEN 'memories' THEN COALESCE((
      SELECT s.setting_value FROM public.site_settings s
      WHERE s.setting_key = 'presentation_published'
    ), 'true') <> 'false'
    WHEN 'wrapped' THEN COALESCE((
      SELECT s.setting_value FROM public.site_settings s
      WHERE s.setting_key = 'presentation_published'
    ), 'true') <> 'false'
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public.attachment_target_is_visible(TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.attachment_target_is_visible(TEXT, TEXT) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.media_file_is_public(media_file_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE((
    SELECT f.is_published AND EXISTS (
      SELECT 1 FROM public.content_attachments ca
      WHERE ca.file_id = f.id
        AND public.attachment_target_is_visible(ca.target_type, ca.target_id)
    )
    FROM public.media_files f
    WHERE f.id = media_file_id
  ), false);
$$;

REVOKE ALL ON FUNCTION public.media_file_is_public(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.media_file_is_public(UUID) TO anon, authenticated;

DROP POLICY IF EXISTS "media_files_public_read" ON public.media_files;
CREATE POLICY "media_files_public_read" ON public.media_files
  FOR SELECT TO anon, authenticated
  USING (public.is_admin() OR public.media_file_is_public(id));

DROP POLICY IF EXISTS "media_files_admin_insert" ON public.media_files;
CREATE POLICY "media_files_admin_insert" ON public.media_files
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "media_files_admin_update" ON public.media_files;
CREATE POLICY "media_files_admin_update" ON public.media_files
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "media_files_admin_delete" ON public.media_files;
CREATE POLICY "media_files_admin_delete" ON public.media_files
  FOR DELETE TO authenticated USING (public.is_admin());

DROP POLICY IF EXISTS "content_attachments_public_read" ON public.content_attachments;
CREATE POLICY "content_attachments_public_read" ON public.content_attachments
  FOR SELECT TO anon, authenticated
  USING (
    public.is_admin()
    OR (
      public.media_file_is_public(file_id)
      AND public.attachment_target_is_visible(target_type, target_id)
    )
  );

DROP POLICY IF EXISTS "content_attachments_admin_insert" ON public.content_attachments;
CREATE POLICY "content_attachments_admin_insert" ON public.content_attachments
  FOR INSERT TO authenticated WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "content_attachments_admin_update" ON public.content_attachments;
CREATE POLICY "content_attachments_admin_update" ON public.content_attachments
  FOR UPDATE TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "content_attachments_admin_delete" ON public.content_attachments;
CREATE POLICY "content_attachments_admin_delete" ON public.content_attachments
  FOR DELETE TO authenticated USING (public.is_admin());

-- O bucket de biblioteca é público para que a apresentação possa abrir os
-- arquivos; metadados e vínculos continuam protegidos pelas políticas acima.
INSERT INTO storage.buckets (id, name, public)
VALUES ('library', 'library', true)
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

DROP POLICY IF EXISTS "storage_public_read_buckets" ON storage.objects;
CREATE POLICY "storage_public_read_buckets" ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id IN ('memories', 'projects', 'gallery', 'decorations', 'library'));
DROP POLICY IF EXISTS "storage_admin_insert_buckets" ON storage.objects;
CREATE POLICY "storage_admin_insert_buckets" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin() AND bucket_id IN ('memories', 'projects', 'gallery', 'decorations', 'library'));
DROP POLICY IF EXISTS "storage_admin_update_buckets" ON storage.objects;
CREATE POLICY "storage_admin_update_buckets" ON storage.objects
  FOR UPDATE TO authenticated
  USING (public.is_admin() AND bucket_id IN ('memories', 'projects', 'gallery', 'decorations', 'library'))
  WITH CHECK (public.is_admin() AND bucket_id IN ('memories', 'projects', 'gallery', 'decorations', 'library'));
DROP POLICY IF EXISTS "storage_admin_delete_buckets" ON storage.objects;
CREATE POLICY "storage_admin_delete_buckets" ON storage.objects
  FOR DELETE TO authenticated
  USING (public.is_admin() AND bucket_id IN ('memories', 'projects', 'gallery', 'decorations', 'library'));

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['media_files', 'content_attachments']
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END $$;

INSERT INTO public.site_settings (setting_key, setting_value)
VALUES
  ('chapter_order', '["opening","memories","gifts","final"]'),
  ('presentation_published', 'true')
ON CONFLICT (setting_key) DO NOTHING;

-- Recarregar o cache da API após as novas tabelas e policies.
NOTIFY pgrst, 'reload schema';

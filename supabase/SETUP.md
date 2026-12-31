# Configuração do Supabase — Happy New Year 2027

## 1. Criar o projeto e executar o SQL
1. Crie um projeto em https://supabase.com.
2. Abra **SQL Editor → New query**.
3. Copie todo o conteúdo de `supabase/schema.sql` e clique em **Run**.

O script cria:
- As 9 tabelas (`timeline_memories`, `projects`, `project_stages`, `gallery_items`, `site_content`, `gifts_2027`, `site_settings`, `media_files`, `content_attachments`).
- A função segura `public.is_admin()` baseada exclusivamente em `app_metadata.role = 'admin'`.
- Row Level Security (RLS) ativado em todas as tabelas (visitantes só leem conteúdos publicados; somente o administrador altera dados).
- Os 5 buckets de Storage (`memories`, `projects`, `gallery`, `decorations`, `library`) com leitura pública e escrita restrita ao administrador.
- A biblioteca reutilizável e seus anexos, com políticas que só expõem metadados e vínculos quando o destino está publicado.
- Sincronização em tempo real (`supabase_realtime`).
- Registros iniciais neutros (`frozen`, `thomas-birthday`, etapas vazias, números `2 0 2 7`, textos iniciais e chaves de configuração).

## 2. Configurar a autenticação (sem cadastro público)
1. No painel do Supabase, acesse **Authentication → Providers → Email** e desative **"Allow new users to sign up"** (ou em **Authentication → Sign In / Providers**, desabilite **Enable Email Signup**).
2. Vá em **Authentication → Users → Add user → Create new user**.
3. Informe o e-mail e uma senha forte para sua conta administrativa (marque **Auto Confirm User**).

## 3. Conceder a claim administrativa confiável (`app_metadata`)
No **SQL Editor**, substitua o e-mail pelo seu e execute:

```sql
UPDATE auth.users
SET raw_app_meta_data = COALESCE(raw_app_meta_data, '{}'::jsonb) || '{"role": "admin"}'::jsonb
WHERE email = 'SEU-EMAIL-AQUI@exemplo.com';
```

> Nunca utilize `user_metadata` para permissões administrativas, pois usuários podem editá-lo. O `app_metadata` só pode ser alterado pelo ambiente seguro do Supabase.

## 4. Obter as chaves públicas (NUNCA use `service_role` no frontend)
Em **Project Settings → API**:
- Copie **Project URL** → `VITE_SUPABASE_URL`
- Copie **anon public key** (ou publishable key) → `VITE_SUPABASE_ANON_KEY`

**Nunca** inclua a chave `service_role` no repositório GitHub, em arquivos `.env` enviados ou no frontend.

## 5. Como testar a segurança após conectar
- **Visitante (sem login):** `SELECT` funciona apenas em registros com `is_published = true`; tentativas de `INSERT`, `UPDATE`, `DELETE` ou upload em Storage retornam erro de permissão (`42501` / `403`).
- **Administrador (`#/admin`):** após login com o e-mail promovido via `app_metadata`, todas as operações de criar, editar, excluir, subir/remover imagens e vídeos persistem no banco e aparecem imediatamente na área pública.

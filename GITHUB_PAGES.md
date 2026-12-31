# Publicação no GitHub Pages — Happy New Year 2027

## 1. Estrutura de hospedagem
- **GitHub Pages:** hospeda o frontend estático gerado por `npm run build` (sem servidor Node.js ativo).
- **Supabase:** fornece banco PostgreSQL, autenticação e armazenamento de mídia, documentos e música.
- **Roteamento:** compatível com GitHub Pages usando hash routing (`#/` para visitantes e `#/admin` para o painel administrativo), evitando erros `404` ao recarregar.

## 2. Configurar os segredos do repositório no GitHub
1. Envie o projeto para seu repositório no GitHub (nunca envie `.env` ou chaves `service_role`).
2. No GitHub, acesse **Settings → Secrets and variables → Actions → New repository secret**.
3. Adicione:
   - `VITE_SUPABASE_URL`: URL do seu projeto Supabase.
   - `VITE_SUPABASE_ANON_KEY`: chave pública `anon` (publishable) do Supabase.

## 3. Ativar o GitHub Pages
1. Acesse **Settings → Pages**.
2. Em **Build and deployment → Source**, selecione **GitHub Actions**.
3. Ao enviar alterações para a branch `main` (ou executar manualmente em **Actions → Deploy to GitHub Pages**), o workflow `.github/workflows/deploy.yml` publicará automaticamente o site com o `VITE_BASE_PATH` configurado para `/<nome-do-repositorio>/`.

## 4. Endereços finais
- **Visitantes:** `https://SEU-USUARIO.github.io/SEU-REPOSITORIO/`
- **Painel administrativo:** `https://SEU-USUARIO.github.io/SEU-REPOSITORIO/#/admin`

## 5. Atualizar conteúdos sem republicar no GitHub
Após publicado, qualquer alteração feita em `#/admin` (linhas do tempo, fotos, vídeos, Frozen, Thomas, galeria, biblioteca de arquivos e anexos, cartas, Wrapped, presentes 2027, ordem dos capítulos e música) é salva diretamente no Supabase e atualiza automaticamente o website público — sem precisar rodar novo deploy no GitHub.

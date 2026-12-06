# WatchLog — Plano de implementação

## 1. Decisão de plataforma

O documento original previa React Native + Expo, mas o uso é pessoal em iPhone e iPad. Em vez de um app nativo, o WatchLog será uma **aplicação web responsiva** (React + TypeScript), instalável na tela de início do iOS/iPadOS como PWA em modo *standalone* (sem barra do Safari), com sincronização automática via servidor. Vantagens: um único código, atualizações instantâneas, sem App Store, sem custo de conta de desenvolvedor, e a mesma base funciona em qualquer navegador.

A "sensação de app" é obtida com: viewport com `viewport-fit=cover`, áreas seguras (`env(safe-area-inset-*)`), barra de abas inferior fixa no iPhone, navegação lateral no iPad, manifest + `apple-touch-icon`, `theme-color` que segue o tema, e transições curtas.

Infraestrutura: servidor Express + tRPC + Drizzle sobre o MySQL gerenciado da plataforma (equivalente ao papel do Supabase no documento: persistência, autenticação e isolamento por usuário). Login via Manus OAuth (sessão em cookie `webdev_app_session`). A chave do TMDB fica apenas no servidor (variável `TMDB_API_KEY`), nunca no bundle — cumprindo o requisito de "camada intermediária no backend".

## 2. Arquitetura

```
client/                     React 19 + Vite + Tailwind v4 + tRPC + React Query
  src/App.tsx               rotas (wouter) + gate de autenticação + AppShell
  src/components/layout/    AppShell, BottomNav, SideNav, PageHeader
  src/components/           PosterCard, PosterRow, Stars, StatusPill, TitleSheet,
                            RatingStars, EmptyState, Skeletons, AddToListDialog
  src/pages/                Home, Search, TitleDetail, Library, Diary, Stats,
                            Lists, ListDetail, Profile
  src/lib/                  formatação (datas, duração), helpers de imagem TMDB
server/
  tmdb.ts                   cliente TMDB (pt-BR com fallback en-US), cache em memória,
                            normalização de filmes/séries/elenco/episódios
  db.ts                     queries Drizzle por usuário (biblioteca, diário, episódios,
                            listas, estatísticas)
  routers/                  tmdb, library, diary, episodes, lists, stats, profile
drizzle/schema.ts           tabelas + migração versionada
```

Fluxo de dados: o cliente nunca fala com o TMDB. `tmdb.search` / `tmdb.details` chamam o servidor, que consulta o TMDB, grava/atualiza o cache local em `titles`, `seasons`, `episodes` (preservando IDs do TMDB para evitar duplicação) e devolve dados normalizados. Dados pessoais ficam em tabelas separadas e sempre filtrados por `userId` (equivalente às políticas RLS do documento).

## 3. Modelo de dados

- `users` (existente) + `displayName`, `avatarUrl`, `bio`, `isPublic`, `theme`.
- `titles`: `tmdbId`, `mediaType` (movie|tv), título/original, sinopse, pôster, backdrop, ano, duração, temporadas/episódios, status de lançamento, gêneros (JSON), direção/elenco (JSON), nota TMDB. Único por (`tmdbId`,`mediaType`).
- `seasons`, `episodes`: cache do TMDB por título, com número, nome, sinopse, data e duração.
- `libraryItems`: (`userId`,`titleId`) único, `status` (watched|watchlist|watching|dropped), `isFavorite`, `rating` 0–10 (meias estrelas), `review`, timestamps.
- `watchEntries` (diário): título, `watchedAt` (data), nota, resenha, plataforma, `isRewatch`; vários registros por título.
- `episodeProgress`: (`userId`,`episodeId`) único, `watched`, `watchedAt`.
- `lists` / `listItems`: listas personalizadas, públicas ou privadas, ordenáveis.
- Preferências de tema em `users.theme` (sincronizadas entre iPhone/iPad).

## 4. Funcionalidades entregues

1. **Início**: destaque do momento, "Continuar assistindo" (séries em andamento com próximo episódio), "Sua fila", "Assistidos recentemente", "Em alta no TMDB" (filmes/séries) e recomendação a partir da última nota alta.
2. **Pesquisa** (multi-busca TMDB em português, filmes, séries e pessoas filtradas; busca local na biblioteca).
3. **Detalhes**: backdrop, pôster, sinopse, gêneros, duração, direção, elenco, nota TMDB; ações Já assisti / Quero assistir / Assistindo / Abandonei; favorito; nota 0–5 com meias estrelas; resenha; registro no diário; adicionar a listas.
4. **Séries**: temporadas em acordeão, marcação de episódio individual, temporada inteira (com confirmação) e série inteira; progresso calculado por episódios; próximo episódio pendente; status automático (em andamento/concluída).
5. **Biblioteca**: grade de pôsteres com filtros (tipo, status, gênero, ano, nota mínima, favoritos) e ordenação (recentes, lançamento, A–Z, melhor nota, mais assistidos); contadores por status.
6. **Diário**: cronologia agrupada por mês, com nota, resenha, plataforma e reassistida; criar/editar/excluir.
7. **Estatísticas**: filmes, séries, episódios, horas estimadas, média, gêneros, diretores/atores mais frequentes, melhores notas, comparação por ano, evolução mensal, abandonados — sem duplicações (títulos distintos).
8. **Listas**: criar, renomear, excluir, adicionar/remover títulos, marcar pública/privada.
9. **Perfil**: nome de exibição, foto (URL), bio, perfil público/privado, tema claro/escuro/automático, resumo, sair, excluir conta e dados.
10. **Qualidade**: estados de carregamento (skeletons), vazios ilustrados, erros com "tentar de novo", confirmações para ações destrutivas, toasts de feedback, acessibilidade (foco visível, rótulos aria), respeito a `prefers-reduced-motion`, layout adaptável de 320 px a iPad Pro.

## 5. Design

Referência dada pelo usuário: experiência visual e de avaliação do Letterboxd, sem copiar a interface. Três direções consideradas: (a) "cinema editorial" — revista de cinema impressa, serifada e quente (0,55); (b) "neon multiplex" — roxo/ciano, glassmorphism (0,25); (c) "minimal suíço" — branco, grid rígido (0,20). Escolhida: **(a) cinema editorial**.

- **Movimento**: editorial cinematográfico — cartazes, papel de programa de cinema e a luz âmbar do projetor.
- **Princípios**: o pôster é o conteúdo; escuro por padrão (sala de projeção), claro como "programa de papel"; densidade calma com muito ar entre prateleiras; toda ação essencial em um toque (folha inferior).
- **Cor**: carvão quente `#0E0D0B`, papel `#F7F2E9`, tinta `#1A1713`; acento **âmbar projetor `#E8A85C`**; apoios: verde-petróleo (assistindo), azul-acinzentado (fila), rosa-terra (abandonado).
- **Layout**: mobile-first; barra inferior translúcida com 5 abas + botão de busca flutuante; no iPad/desktop, trilho lateral fixo e conteúdo até 1440 px; herói full-bleed com gradiente que funde o backdrop no fundo.
- **Elementos assinatura**: perfurações de película como divisor; textura de grão sutil; numeração editorial nas prateleiras ("01").
- **Interação**: folhas (drawers) no mobile e diálogos no desktop; atualizações otimistas ao marcar episódios/notas; toasts discretos.
- **Animação**: 160–260 ms, ease-out; entrada escalonada dos pôsteres; hover com leve zoom; nada acima de 300 ms; desativada com movimento reduzido.
- **Tipografia**: **Fraunces** (display, títulos e números grandes) + **Inter** (interface). Hierarquia: display 28–44 px, corpo 15 px, rótulos 12 px em caixa alta com tracking.
- **Essência**: "O caderno de cinema que lembra por você" — pessoal, cinéfilo, preciso.
- **Voz**: "Sua próxima sessão começa aqui." / "Na fila, esperando a hora certa."
- **Marca**: wordmark "WatchLog" em Fraunces com ponto âmbar; símbolo: quadrado arredondado com perfurações de filme.
- **Cor proprietária**: âmbar projetor.

## 6. Limites e decisões

- TMDB exige chave gratuita do usuário (`TMDB_API_KEY`); sem ela, a busca mostra um aviso claro e o restante do app continua funcional com o que já estiver na biblioteca.
- Sem serviços de streaming: a "plataforma em que assistiu" é texto livre/atalhos (Netflix, Prime, Max, Disney+, cinema, mídia física).
- Recursos sociais avançados (seguidores, comentários) ficam fora da primeira versão, mas listas e perfis já têm visibilidade pública.
- Datas do diário são tratadas como datas locais (`YYYY-MM-DD`) para não deslocar o dia por fuso.

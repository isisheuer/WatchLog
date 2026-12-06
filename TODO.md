# WatchLog — ToDo

## Base e identidade
- [ ] Projeto React/tRPC/Drizzle configurado, tema claro/escuro/automático persistido por usuário e layout responsivo de iPhone (320 px) a iPad Pro, com barra inferior e áreas seguras.
- [ ] Login real com Manus OAuth, sessão validada no servidor, rotas protegidas e tela de boas-vindas para visitantes.
- [ ] Marca WatchLog aplicada (wordmark, ícone, manifest PWA instalável em iPhone/iPad) e rodapé com atribuição ao TMDB.

## Catálogo (TMDB)
- [ ] Pesquisa de filmes e séries por nome, inclusive em português, com resultados de pôster, ano e tipo; pessoas filtradas.
- [ ] Detalhes importados automaticamente: título original/traduzido, pôster/backdrop, sinopse, ano e data, gêneros, elenco, direção, duração, temporadas e episódios, status de lançamento.
- [ ] Chave do TMDB somente no servidor; cache local em `titles/seasons/episodes` com IDs do TMDB para evitar duplicação; sem dados fictícios quando a chave existir.

## Biblioteca e status
- [ ] Adicionar título com um toque em Já assisti / Quero assistir / Assistindo / Abandonei; item único por usuário e título (sem duplicatas); remover e editar.
- [ ] Grade de pôsteres com filtros (filmes, séries, status, gênero, ano, nota, favoritos) e ordenação (recentes, lançamento, A–Z, melhor nota, mais assistidos).
- [ ] Favoritos e nota pessoal 0–5 estrelas (meias estrelas), independente da nota do TMDB; média pessoal exibida.

## Diário
- [ ] Registro cronológico com título, data, nota, resenha, plataforma e reassistida; múltiplos registros por título preservados; criar, editar e excluir com confirmação.

## Séries e episódios
- [ ] Temporadas e episódios individuais listados, com marcação individual, de temporada inteira (com confirmação) e atualização automática do progresso e da data.
- [ ] Progresso calculado pelos episódios registrados; próximo episódio pendente visível; séries identificadas como concluídas, em andamento ou abandonadas.

## Listas
- [ ] Criar, renomear e excluir listas; adicionar/remover títulos; listas privadas ou públicas.

## Estatísticas
- [ ] Totais de filmes, séries e episódios, horas estimadas, média de notas, gêneros/diretores/atores mais frequentes, melhores notas, comparação entre anos, evolução mensal e abandonados — sem duplicações.

## Perfil e sincronização
- [ ] Nome de exibição, foto, bio, perfil público/privado, tema e saída; exclusão de conta e dados pessoais.
- [ ] Dados isolados por usuário no servidor (equivalente a RLS) e sincronizados entre iPhone e iPad.

## Qualidade
- [ ] Estados de carregamento, vazios e erros com nova tentativa; ações destrutivas confirmadas; toasts; acessibilidade e movimento reduzido; diagnóstico TypeScript sem erros; checkpoints salvos.

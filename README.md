# FutStats

App para treinadores de futebol registrarem os jogos do time: elenco por categoria, quem jogou, minutos, gols, assistências, desarmes, defesas, cartões e nota de cada atleta. Funciona offline e guarda tudo no próprio celular.

Plano do produto e plano técnico: documento "FutStats: plano do app de estatísticas para treinadores".

## Rodar no computador

Precisa do [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm install
npm run dev      # abre em http://localhost:5173
npm test         # testes do banco, backup e regras
npm run build    # gera a versão final em dist/
```

Para abrir no celular na mesma rede Wi-Fi: `npm run dev -- --host` e acesse o endereço "Network" que aparecer.

## Publicar e atualizar

1. Crie um repositório no GitHub e envie este projeto na branch `main`.
2. No repositório: **Settings > Pages > Source = GitHub Actions**.
3. Cada `git push` na `main` roda os testes e publica em `https://<usuario>.github.io/<repositorio>/`.
4. No celular Android, abra o link no Chrome e toque em **Instalar app**. As atualizações chegam sozinhas na próxima vez que o app for aberto com internet.

## Estrutura

```text
src/
  app/        rotas, layout, categoria ativa
  db/         banco local (Dexie/IndexedDB), categorias, backup
  domain/     tipos e regras puras
  features/   telas: inicio, elenco, jogos, estatisticas, ajustes, categorias
  ui/         componentes visuais reutilizáveis
tests/        testes (Vitest)
```

## Fases

- [x] Fase 1: app instalável, banco local, categorias, elenco, backup
- [x] Fase 2: campo livre com arrastar
- [x] Fase 3: lançamento pós-jogo (rascunho automático, validações, resumo)
- [x] Fase 4: estatísticas e exportação para Excel
- [x] Fase 5: cronômetro e substituições ao vivo

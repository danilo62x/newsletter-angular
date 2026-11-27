# Newsletter & E-mail marketing / Angular

[Read in English](./README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE) ![Free](https://img.shields.io/badge/price-free-brightgreen)

Plataforma de newsletter em Angular 19 + Tailwind: o site público é a própria publicação — arquivo de edições, edição com corpo em blocos e tempo de leitura, e página de assinatura por plano. A área logada traz editor de campanha com blocos, prévia desktop e celular, teste A/B de assunto e agendamento; assinantes com importação de CSV e tags em lote; segmentos com contagem ao vivo; automações de boas-vindas com desempenho por passo; e relatórios de abertura, cliques e cancelamento. Toda taxa é derivada — campanha em rascunho mostra "—", não 0%. i18n pt-BR/en/es, PWA, dark mode.

## Destaques

- Editor em blocos com prévia desktop e celular
- Teste A/B de assunto com vencedora marcada
- Segmentos com contagem ao vivo
- Automações de boas-vindas por passo
- i18n pt-BR/en/es, PWA, dark mode

## Telas em destaque

- Edição: Corpo em blocos e leitura
- Editor: Blocos, A/B e agendamento
- Assinantes: Filtros, tags e importação
- Relatórios: Abertura, cliques e cancelamento

## Stack

- Angular 19
- TypeScript
- Tailwind CSS v4
- Transloco
- ApexCharts
- RxJS

## Requisitos

- Node.js 20 ou mais novo, com npm

## Como rodar

```bash
npm install
npm run dev
```

O servidor de desenvolvimento mostra a URL local para abrir.

Conta de demonstração:

- `editor@boletim.com` / `demo123`

## Build de produção

```bash
npm run build
```

Gera o pacote de produção em `dist/`; para conferir localmente, `npm run preview`. Qualquer hospedagem estática serve; para as rotas no cliente, redirecione caminhos desconhecidos para `index.html`.

## Estrutura do projeto

```
src/app/
├── components/  app, layout, nl, ui
├── core/  data, guards, services
├── lib/
├── pages/  app, public
```

## Outras tecnologias

Este template também existe em outras 4 tecnologias, com as mesmas telas e a mesma identidade visual. Todas são gratuitas:

- React 19: https://github.com/danilo62x/newsletter-react
- Vue 3: https://github.com/danilo62x/newsletter-vue3
- Laravel 11: https://github.com/danilo62x/newsletter-laravel
- HTML estático: https://github.com/danilo62x/newsletter-html

Mais templates gratuitos (painéis admin, sistemas por segmento e apps Flutter): https://github.com/danilo62x?tab=repositories

## Licença

[MIT](./LICENSE), copyright 2026 Danilo Quinelato.

---
id: execucao
title: Como executar
sidebar_label: Como executar
slug: /execucao
description: Suba o frontend em modo demonstração ou conecte aos microsserviços reais.
---

# Como executar

O projeto tem duas partes independentes:

- `UI/BrainstormUI` — frontend Angular;
- `UserServiceApi`, `TeamServiceApi`, `IdeaServiceApi`, `HypothesisServiceApi`, `FeedbackApi` e
  `BranchstormApi` (gateway) — backend .NET.

## Pré-requisitos

| Ferramenta | Versão mínima |
| ---------- | ------------- |
| Node.js    | 20            |
| npm        | 10            |
| .NET SDK   | 8             |

## Frontend

```bash
npm install
npm start
```

A aplicação abre em [http://localhost:4200](http://localhost:4200).

### Escolhendo o ambiente

O botão no cabeçalho (ao lado do idioma) alterna entre:

| Opção        | Origem dos dados                                            |
| ------------ | ----------------------------------------------------------- |
| Demo         | mocks no navegador; nenhum serviço .NET precisa estar ativo |
| API local    | gateway em `http://localhost:5010` (via proxy no dev)        |
| API produção | `https://api.branchstorm.tech`                              |

A escolha fica em `bs.env` no `localStorage` e recarrega a página. Dentro da Demo, as flags
`bs.mock.*` continuam controlando cada serviço; para restaurar os dados semeados:

```js
localStorage.removeItem('bs.mock.db.v3');
location.reload();
```

### Conectando ao gateway local

Suba o `BranchstormApiClient` em `http://localhost:5010` e selecione **API local**. Em
desenvolvimento o `proxy.conf.json` encaminha `/api/**` para essa porta, evitando CORS:

```json
{
  "/api": { "target": "http://localhost:5010", "changeOrigin": true }
}
```

Em build de produção, a opção **API local** aponta diretamente para `localhost:5010` e depende de
CORS habilitado no gateway.

:::info Autenticação provisória
Enquanto o backend não possui login, o frontend guarda a pessoa selecionada no `localStorage` e
envia o cabeçalho `X-User-Code` em todas as requisições. É uma solução de MVP, não de produção.
:::

## Build de produção

```bash
npm run build
```

O resultado fica em `dist/branchstorm-ui/browser`. Por padrão o ambiente de produção aponta para
`https://api.branchstorm.tech`; o seletor de ambiente continua disponível para trocar a origem dos
dados em tempo de execução.

## Testes e qualidade

```bash
npm test            # Vitest
npm run lint        # ESLint (TypeScript + templates Angular)
npm run format      # Prettier
npm run format:check
```

## Documentação

O site Docusaurus é um pacote separado em `documentation/`:

```bash
npm run docs:dev     # http://localhost:3000
npm run docs:build   # build estático
npm run docs:serve   # serve o build local
```

O build gera `documentation/build`, que pode ser publicado em `docs.branchstorm.tech`.

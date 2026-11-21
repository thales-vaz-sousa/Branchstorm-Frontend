---
id: api
title: Contrato da API
sidebar_label: Contrato da API
slug: /api
description: Endpoints, modelos de request/response, enums e compatibilidade do Branchstorm.
---

# Contrato da API

O frontend fala com um único host: o **gateway**. Em desenvolvimento, `environment.apiUrl` é
vazio e o `proxy.conf.json` encaminha `/api/*` para o gateway local (`http://localhost:5010`).
Em produção, a base é `https://api.branchstorm.tech`.

O seletor no cabeçalho alterna entre **Demo** (mocks), **API local** e **API produção**. A escolha
fica em `localStorage` (`bs.env`) e recarrega a aplicação; `ApiClient` e `mock-mode` leem essa
escolha em tempo de execução.

```ts
// src/environments/environment.ts
export const environment: AppEnvironment = {
  production: true,
  apiUrl: 'https://api.branchstorm.tech',
  docsUrl: 'https://docs.branchstorm.tech',
  // Valor inicial quando não há escolha salva no seletor de ambiente.
  useMocks: true,
};
```

## Convenções

| Item             | Convenção                                                             |
| ---------------- | --------------------------------------------------------------------- |
| Formato          | JSON (`application/json`)                                             |
| Códigos          | `string` opaca, gerada pelo backend                                   |
| Datas            | ISO 8601 em UTC                                                       |
| Autenticação     | o UI envia `X-User-Code`, mas o gateway ainda não o usa                |
| Correlação       | o UI envia `X-Correlation-Id`, mas o gateway ainda não o ecoa         |
| Erros            | o gateway ainda não retorna `ProblemDetails` de forma consistente     |
| Paginação        | não implementada; as listas retornam todos os registros               |

Cabeçalhos enviados pelo frontend:

```http
X-User-Code: user-pedro
X-Correlation-Id: 6f1c2f1e-7d4a-4f4e-9a3e-2f0a1b7c9d11
```

## Enums

O gateway usa **strings** nos requests; o domínio responde com **strings em PascalCase**. Os
modelos do UI continuam com enums numéricos e são convertidos nos `data-access services`.

### `LinkType` (request)

| Valor no UI | Valor enviado |
| ----------- | ------------- |
| `0`         | `"problem"`   |
| `1`         | `"solution"`  |
| `2`         | `"version"`   |

### `LinkValidation` (request)

| Valor no UI | Valor enviado  |
| ----------- | -------------- |
| `0`         | `"not_tested"` |
| `1`         | `"validated"`  |
| `2`         | `"refuted"`    |

### `LinkStatus` (response, string)

`Open` · `Selected` · `Discarded` · `Final`

### `TeamMemberRole` (request)

| Valor no UI | Valor enviado  |
| ----------- | -------------- |
| `0`         | `"Admin"`      |
| `1`         | `"Owner"`      |
| `2`         | `"Collaborator"` |
| `3`         | `"Evaluator"`  |

:::note Adapters
`IdeaApi`, `TeamApi`, `FeedbackApi` e `HypothesisApi` fazem a conversão. A resposta também é
normalizada: `type`, `status` e `validation` aceitam PascalCase ou snake_case; `role` aceita
string ou número. Componentes, stores e modelos não foram alterados.
:::

## Pessoas — RF01

### `GET /api/user`

Lista pessoas. Todos os filtros são opcionais e combináveis.

| Query   | Tipo       | Descrição                                  |
| ------- | ---------- | ------------------------------------------ |
| `codes` | repetível  | busca em lote por códigos                  |
| `code`  | `string`   | filtro exato por código                    |
| `name`  | `string`   | busca por nome                             |
| `email` | `string`   | busca por e-mail                           |

```http
GET /api/user?codes=user-pedro&codes=user-thales
```

**200** → `UserResult[]`

### `GET /api/user/{code}`

**200** → `UserResult` · **404** → `ProblemDetails`

### `POST /api/user`

```json
{
  "name": "Ana Souza",
  "email": "ana@branchstorm.tech"
}
```

**201** → `UserResult`

### Modelos

```ts
interface UserResult {
  readonly code: string;
  readonly name: string;
  readonly email: string;
}

interface CreateUserRequest {
  readonly name: string;
  readonly email: string;
}
```

## Equipes — RF02

### `GET /api/team` — não disponível no gateway

O gateway só expõe `GET /api/team/{code}`. Fora do modo Demo, `TeamApi.findByUser()` reconstrói a
lista a partir de `RecentStore` + `GET /api/team/{code}`.

### `GET /api/team/{code}`

**200** → `TeamResult` · **404** → `ProblemDetails`

### `POST /api/team`

```json
{
  "name": "Branchstorm",
  "members": [
    { "userCode": "user-pedro", "role": "Owner" },
    { "userCode": "user-ana", "role": "Evaluator" }
  ]
}
```

**201** → `TeamResult`

### `PATCH /api/team/{code}`

Atualiza nome e membros. O payload é o mesmo de criação.

```json
{
  "name": "Branchstorm Labs",
  "members": [
    { "userCode": "user-pedro", "role": "Owner" },
    { "userCode": "user-thales", "role": "Collaborator" }
  ]
}
```

**200** → `TeamResult`

### Modelos

```ts
interface TeamMember {
  readonly teamCode?: string | null;
  readonly userCode: string;
  readonly role: TeamMemberRole;
}

interface TeamResult {
  readonly code: string;
  readonly name: string;
  readonly members: readonly TeamMember[];
}

interface CreateTeamRequest {
  readonly name: string;
  readonly members: readonly TeamMember[];
}
```

## Ideias — RF03 a RF06

### `GET /api/idea` — não disponível no gateway

O gateway não lista raízes. Fora do modo Demo, `IdeaApi.findRoots()` usa `RecentStore.ideas()`
filtradas por `teamCode` e busca cada uma com `GET /api/idea/{code}`.

### `GET /api/idea/{code}`

**200** → `LinkResult` · **404** → `ProblemDetails`

### `GET /api/idea/tree/{code}`

Retorna a **árvore completa** a partir da raiz informada, incluindo nós descartados.

**200** → `LinkResult[]` (lista plana; a hierarquia é montada por `fatherCode`)

### `POST /api/idea`

Cria um problema raiz (`fatherCode: null`) ou um filho.

```json
{
  "fatherCode": null,
  "type": "problem",
  "title": "Reduzir o desperdício no refeitório",
  "description": "Estudantes deixam comida no prato...",
  "autorCode": "user-pedro",
  "teamCode": "team-branchstorm",
  "reason": "Dor observada em entrevistas."
}
```

Regras de tipo:

| Pai                  | Tipo do filho   |
| -------------------- | --------------- |
| —                    | `"problem"`     |
| `Problem`            | `"solution"`    |
| `Solution`/`Version` | `"version"`     |

**201** → `LinkResult`

### `PUT /api/idea/select/{code}`

Seleciona o nó e descarta os irmãos. O DTO do gateway exige `validation` (o serviço de Ideias
usa apenas `reason`).

```json
{ "validation": "not_tested", "reason": "Menor custo de implantação." }
```

**200** → `LinkResult`

### `PUT /api/idea/final/{code}` — não disponível no gateway

Fora do modo Demo, o botão **Marcar como final** fica oculto e nenhuma requisição é enviada.

### `PUT /api/idea/validation/{code}`

Atualiza a validação do nó. Usado pela integração de Hipóteses (RF09).

```json
{
  "validation": "validated",
  "reason": "Hipótese validada no teste com 40 estudantes."
}
```

**200** → `LinkResult`

### Modelos

```ts
interface LinkResult {
  readonly code: string;
  readonly fatherCode: string | null;
  readonly type: 'Problem' | 'Solution' | 'Version';
  readonly title: string;
  readonly description: string | null;
  readonly status: 'Open' | 'Selected' | 'Discarded' | 'Final';
  readonly validation: 'NotTested' | 'Validated' | 'Refuted';
  readonly autorCode: string | null;
  readonly teamCode: string | null;
  readonly reason: string | null;
  readonly creationDate: string;
  readonly history: readonly LinkHistoryResult[];
}

interface LinkHistoryResult {
  readonly code: string;
  readonly linkCode: string;
  readonly event: string;
  readonly creationDate: string;
}
```

## Hipóteses — RF07 a RF09

### `GET /api/hypothesis?linkCode={code}`

**200** → `HypothesisResult[]`

### `POST /api/hypothesis`

```json
{
  "linkCode": "link-reserva-1dia",
  "description": "Estudantes aceitam reservar com 1 dia de antecedência.",
  "successCriteria": "Mais de 70% das reservas concluídas até 18h."
}
```

**201** → `HypothesisResult`

### `PUT /api/hypothesis/result/{code}`

```json
{ "result": "Validated" }
```

O `reason` existe no formulário do UI, mas `HypothesisResultDto` aceita somente `result`; o
`HypothesisApi` remove o campo antes de enviar.

**200** → `HypothesisResult`

Ao registrar o resultado, o serviço de Hipóteses chama
`PUT /api/idea/validation/{linkCode}` no serviço de Ideias. Essa é a integração do **RF09**.

### Modelos

```ts
interface HypothesisResult {
  readonly code: string;
  readonly linkCode: string;
  readonly description: string;
  readonly successCriteria: string;
  readonly result: 'Validated' | 'Refuted' | null;
  readonly creationDate: string;
}

interface CreateHypothesisRequest {
  readonly linkCode: string;
  readonly description: string;
  readonly successCriteria: string;
}

interface RegisterHypothesisResultRequest {
  readonly result: 'Validated' | 'Refuted';
  readonly reason?: string | null;
}
```

## Feedback — RF10 e RF11

### `GET /api/feedbacks?linkCode={code}`

**200** → `FeedbackResult[]`

### `POST /api/feedbacks`

Só é aceito quando o nó está com status `Open`.

```json
{
  "linkCode": "link-reserva-1dia",
  "autorCode": "user-ana",
  "text": "O fluxo é simples, mas o lembrete precisa ser mais visível.",
  "rating": 4
}
```

**201** → `FeedbackResult` · **409** se o nó não estiver aberto

### Modelos

```ts
// Modelo do UI (`test`); no gateway o campo é `text`.
interface FeedbackResult {
  readonly code: string;
  readonly linkCode: string;
  readonly autorCode: string;
  readonly test: string;
  readonly rating: number;
  readonly creationDate: string;
}

interface CreateFeedbackRequest {
  readonly linkCode: string;
  readonly autorCode: string;
  readonly test: string;
  readonly rating: number;
}
```

## Erros

O contrato alvo é `ProblemDetails`, mas o gateway atual ainda devolve `404` vazio e `BadRequest()`
sem corpo em alguns casos. A interface mostra mensagens genéricas nessas situações.

```json
{
  "title": "Nó não está aberto para feedback",
  "status": 409,
  "detail": "Somente nós com status Open aceitam feedback.",
  "errors": {}
}
```

O `errorInterceptor` converte a resposta em `ApiError`:

```ts
type ApiErrorKind =
  | 'validation'
  | 'not-found'
  | 'conflict'
  | 'unauthorized'
  | 'server'
  | 'network'
  | 'unknown';
```

| HTTP | `kind`         | Tratamento na interface                              |
| ---- | -------------- | ---------------------------------------------------- |
| 400  | `validation`   | mensagens por campo no formulário                     |
| 401  | `unauthorized` | encerra a sessão e volta para `/entrar`               |
| 404  | `not-found`    | `EmptyStateComponent` com ação de retorno             |
| 409  | `conflict`     | notificação com o motivo retornado pelo backend       |
| 5xx  | `server`       | notificação genérica e opção de tentar novamente      |
| —    | `network`      | aviso de conexão e fallback para dados recentes       |

## Tabela-resumo

| Método | Rota                            | Requisito | Gateway |
| ------ | ------------------------------- | --------- | ------- |
| GET    | `/api/user`                     | RF01      | sim     |
| GET    | `/api/user/{code}`              | RF01      | sim     |
| POST   | `/api/user`                     | RF01      | sim     |
| GET    | `/api/team`                     | RF02      | não     |
| GET    | `/api/team/{code}`              | RF02      | sim     |
| POST   | `/api/team`                     | RF02      | sim     |
| PATCH  | `/api/team/{code}`              | RF02      | sim     |
| GET    | `/api/idea`                     | RF03, RF06 | não   |
| GET    | `/api/idea/{code}`              | RF06      | sim     |
| GET    | `/api/idea/tree/{code}`         | RF06      | sim     |
| POST   | `/api/idea`                     | RF03, RF04 | sim   |
| PUT    | `/api/idea/select/{code}`       | RF05      | sim     |
| PUT    | `/api/idea/final/{code}`        | RF05      | não     |
| PUT    | `/api/idea/validation/{code}`   | RF09      | sim     |
| GET    | `/api/hypothesis`               | RF07      | sim     |
| POST   | `/api/hypothesis`               | RF07      | sim     |
| PUT    | `/api/hypothesis/result/{code}` | RF08, RF09 | sim   |
| GET    | `/api/feedbacks`                | RF11      | sim     |
| POST   | `/api/feedbacks`                | RF10      | sim     |

## Notas de compatibilidade

- **Enums.** Requests em snake_case (`"problem"`, `"not_tested"`) ou string de papel
  (`"Owner"`); responses em PascalCase. Os `data-access services` adaptam os modelos do UI.
- **`LinkResult.history`** vem embutido no nó. O frontend não faz uma chamada separada para o
  histórico.
- **`GET /api/idea/tree/{code}`** devolve `404` quando a árvore está vazia; `IdeaApi.findTree()`
  converte para `[]`.
- **Equipes** são atualizadas com `PATCH`, não `PUT`.
- **Rotas de ação** usam o verbo antes do código: `/select/{code}`, `/validation/{code}` e
  `/result/{code}`.
- **Listagem de times/ideias** fora da Demo vem de `RecentStore`, usando apenas `GET` por código.
- **Marcar como final** só aparece na Demo, até o gateway expor a rota.
- **Hipóteses e Feedback** ainda dependem da implementação dos respectivos microsserviços; na Demo
  os mocks continuam completos.

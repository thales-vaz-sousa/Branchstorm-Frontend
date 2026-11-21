# Branchstorm UI — Guia de Design

Design system do frontend Angular (BranchstormUI). Este documento é a referência
visual do projeto: cores, tipografia, espaçamento, bordas, componentes, padrões
de layout e motion. A fonte da verdade em código são os tokens em
`src/styles/_tokens.scss`. Quando este guia e o código divergirem, atualize os
dois no mesmo PR.

## Princípios

1. **Densidade útil.** Quem usa o Branchstorm todo dia precisa escanear muitos
   problemas e soluções. Priorize informação visível sobre espaço decorativo.
2. **Uma cor de ação.** O teal marca ação primária, seleção e foco. Não marca
   títulos, rótulos, bordas decorativas nem fundos.
3. **Uma família tipográfica.** Hierarquia vem de tamanho e peso, não de
   trocar de fonte.
4. **Nada de enfeite.** Sem glow, sem sombra colorida, sem gradiente, sem
   ícone dentro de caixinha tintada, sem ilustração genérica, sem emoji.
5. **Copy funcional.** Frases dizem o que a tela faz. Sem slogan.

## Identidade

- **Produto:** ferramenta de decisão em árvore. Problema na raiz, soluções como
  ramos, versões preservadas.
- **Cor de ação:** teal. Só isso.
- **Marca:** folha em `public/brand/leaf-green.png` e `leaf-white.png` no
  cabeçalho e favicon. Sem quadrado branco com logo no conteúdo da página e sem
  efeito de brilho. `wide.png` pode aparecer apenas em tela de boas-vindas ou
  documentação.
- **Rodapé:** texto simples com copyright e link de documentação. Capybara sai.

## Cores (tokens)

Dois temas com os mesmos nomes de token. O escuro segue o sistema por padrão.

| Token            | Claro                 | Escuro                | Uso                                          |
| ---------------- | --------------------- | --------------------- | -------------------------------------------- |
| `--bg`           | `#f7f8f7`             | `#101213`             | Fundo da página                              |
| `--surface`      | `#ffffff`             | `#171a1b`             | Cartões, painéis, menus, diálogos            |
| `--surface-2`    | `#f0f2f1`             | `#1e2223`             | Cabeçalho de tabela, hover, campo desabilitado |
| `--ink`          | `#15191a`             | `#e9ecea`             | Texto principal                              |
| `--muted`        | `#5b6568`             | `#9aa3a0`             | Texto secundário, metadados                  |
| `--line`         | `#dfe3e2`             | `#2a3032`             | Bordas 1px, separadores, conectores          |
| `--accent`       | `#156e79`             | `#4db6c4`             | Ação primária, foco, seleção                 |
| `--accent-fill`  | `#156e79`             | `#4db6c4`             | Fundo de botão primário                      |
| `--on-accent`    | `#ffffff`             | `#101213`             | Texto sobre `--accent-fill`                  |
| `--accent-soft`  | `#e3f0f2`             | `#1a2e32`             | Linha selecionada, fundo de item ativo       |
| `--danger`       | `#b42318`             | `#f2877d`             | Erro, refutado                               |
| `--overlay`      | `rgba(21,25,26,.46)`  | `rgba(0,0,0,.62)`     | Scrim de diálogo e drawer                    |

Regras:

- `--accent` é usado como texto só quando passa WCAG AA sobre o fundo. No claro,
  use o tom escuro `#156e79`. Não use `#1a8796` em texto pequeno.
- Teal não aparece em títulos, eyebrows, logo ou bordas de cards.
- Status e validação usam `--ink`, `--muted`, `--accent` e `--danger`. Não criar
  cores novas por status.
- Nenhum valor hexadecimal direto em componente. Só tokens.

## Tipografia

- **Família única:** IBM Plex Sans (400, 500, 600) para todo o texto.
- **Mono:** IBM Plex Mono (400, 500) para datas, contadores, IDs de versão
  (`v2`, `a3f9`), caminhos de ramificação e metadados numéricos.
- **Escala** (base 15px, entrelinha 1.5):

| Token       | Tamanho  | Uso                              |
| ----------- | -------- | -------------------------------- |
| `--text-xs` | 12px     | Metadados, legenda               |
| `--text-sm` | 13px     | Tabela, texto de apoio           |
| `--text-md` | 15px     | Corpo                            |
| `--text-lg` | 17px     | Título de painel, nome de nó     |
| `--text-xl` | 20px     | Título de seção                  |
| `--text-2xl`| 26px     | Título de página                 |

- **Peso:** 400 corpo, 500 rótulos e controles, 600 títulos.
- **Títulos de página:** 26px, peso 600, sentence case, sem letter-spacing extra.
- **Rótulos de seção:** 13px, peso 600, cor `--muted`, sentence case.
  **Não usar caixa alta nem letter-spacing largo.**
- Texto em PT-BR direto, verbo no imperativo ("Criar problema", "Salvar alterações").
- Datas: `5 out 2026` em listas; data completa com `5 de outubro de 2026` em
  tooltip ou detalhe. Números e datas em mono.

## Espaçamento, raios e bordas

- Espaçamento em múltiplos de **4px**: 4, 8, 12, 16, 24, 32, 48.
- Respiro de página: 24px nas laterais; altura de linha de tabela 40px.
- **Raios:**
  - Controles (botão, input, select): **6px** (`--radius-control`).
  - Superfícies (cartão, painel, diálogo, menu): **8px** (`--radius-surface`).
  - Badge e tag de status: **4px** (`--radius-badge`). Nada de pílula.
  - Nó da árvore: **4px**.
- Bordas: 1px `--line`. Diálogo pode ter sombra sutil (`--dialog-shadow`:
  `0 12px 32px rgba(0,0,0,.12)` no claro, `0 12px 32px rgba(0,0,0,.4)` no escuro).
  Cartão e painel não têm sombra.
- Largura máxima de página: 1200px. Página de texto (Sobre): 640px. Mapa e
  tabela ocupam a largura disponível.

## Motion

- Durações: **120ms** para hover e foco, **180ms** para abrir e fechar.
- Easing: `cubic-bezier(.2,0,0,1)`.
- Animações permitidas: drawer e bottom sheet (translate + fade), menu e
  tooltip, pan e zoom do mapa, loader.
- Sem reveal no scroll, sem entrada escalonada de cards, sem parallax.
- Tudo respeita `prefers-reduced-motion` (reset global em `_base.scss`).

## Ícones

- Conjunto único: **Lucide**, 16px no texto e 20px em botão de ícone, traço 1.5.
- Sem caixinha tintada, sem fundo, sem cor de destaque fixa. Cor do ícone é
  `--muted` ou `--ink`; `--accent` só em estado ativo.

## Componentes (`shared/ui/`)

- **Button:** primário (fundo `--accent-fill`), secundário (borda `--line`,
  fundo `--surface`), texto (sem borda). Altura 36px (padrão) e 32px (compacto).
- **IconButton:** 32×32, área de toque mínima 40×40 no mobile.
- **Input / Select / Textarea:** altura 36px, borda `--line`, foco com anel 2px
  `--accent` e offset 2px.
- **Field:** rótulo acima, erro abaixo em `--danger`, hint em `--muted`.
- **Badge:** texto em `--text-xs`, peso 500, borda 1px, raio 4px. Ver tabela de
  status.
- **StatusDot:** ponto de 8px com a cor do status + texto. Substitui pill em
  listas e na árvore.
- **SegmentedControl:** para alternar entre 2 a 4 opções de visão (Todas, Abertas,
  Selecionadas). Substitui os chips de filtro.
- **Table:** cabeçalho em `--surface-2`, linhas de 40px, separador 1px, hover em
  `--surface-2`, ordenação por clique no cabeçalho.
- **Dialog:** diálogo centralizado, máximo 480px, título, corpo, rodapé com
  ações à direita. No mobile vira bottom sheet (CDK + `DialogShell`).
- **Menu, Tabs, Tooltip:** CDK, sem sombra forte.
- **Banner:** info, aviso e erro. Usado para "Dados de demonstração" e erro de
  carregamento com "Tentar de novo".
- **EmptyState:** texto curto, uma ação. Sem ilustração.
- **Spinner:** inline. **Loader da marca:** só na carga inicial da aplicação.
- **Avatar:** círculo 28px com iniciais em `--surface-2` e texto `--ink`.
  Sem cor por usuário.
- **RatingStars**, **Role** e **Validation** badges seguem o mesmo padrão de Badge.

Foco sempre visível: anel 2px `--accent` com offset 2px. Nunca remover outline
sem substituir.

## Estados de problema, validação e papel

| Estado      | Rótulo PT     | Apresentação                                 |
| ----------- | ------------- | -------------------------------------------- |
| `open`      | Aberta        | Ponto vazio em `--muted`                     |
| `selected`  | Selecionada   | Ponto cheio em `--accent`                    |
| `discarded` | Descartada    | Ponto cheio em `--line`, texto `--muted`, riscado |
| `final`     | Final         | Ponto com anel em `--accent` e texto `--ink` |
| `notTested` | Não testada   | Ponto vazio em `--line`                      |
| `validated` | Validada      | Ponto cheio em `--ink`                       |
| `refuted`   | Refutada      | Ponto cheio em `--danger`                    |

Status aparece sempre com texto. A cor reforça, não substitui o rótulo.

Tipos de nó: Problema / Solução / Versão. Papéis: Administrador, Proprietário,
Colaborador, Avaliador.

## Padrões de layout

### Cabeçalho global

- Uma linha de 56px. Esquerda: folha e nome do produto. Centro-esquerda: links
  de seção (Equipes, Sobre o Projeto) com sublinhado 2px `--accent` no ativo.
  Direita: idioma, menu do usuário.
- Sem fundo colorido, borda inferior 1px `--line`.

### Equipes (lista)

- Cabeçalho: título "Equipes", descrição curta à esquerda; botão primário
  "Criar equipe" à direita.
- Lista em linhas, não em cards. Colunas: nome, membros (avatares empilhados
  com contagem), problemas abertos, última atividade (mono, data curta).
- Linha inteira clicável. Seta à direita só no hover.
- "Abertas recentemente" vira uma seção com 3 linhas no fim da lista, não chips.

### Problemas (tabela)

- Cabeçalho: nome da equipe, contagem de membros e ação "Novo problema" à direita.
- Barra de ferramentas: campo de busca, SegmentedControl de status, select de
  autor e select de ordenação.
- Tabela densa com colunas: **Problema** (título, descrição truncada em uma
  linha abaixo em `--muted`), **Status**, **Autor**, **Atualizado** (mono),
  **Soluções** (número), **Finais** (número).
- Larguras fixas: **Status** 120px, **Autor** 160px, **Atualizado** 110px,
  **Soluções** e **Finais** 80px cada. **Problema** ocupa o restante.
- Título em uma linha com elipse. Descrição em uma linha com elipse, `--muted`,
  `--text-sm`. Nada de quebra irregular de metadados: autor e data ficam na
  mesma linha, com elipse no nome se faltar espaço.
- Altura de linha fixa em 56px (título + descrição).
- Ordenação por clique no cabeçalho. Paginação ou scroll virtual acima de 50
  linhas. Ação de linha: clique abre a árvore.
- **Membros:** painel lateral fixo de 320px no desktop, com lista, papel editável
  (select) e formulário de adicionar. No mobile vai para aba ou sheet.

### Árvore (mapa)

- Canvas em tela cheia, fundo `--bg` com grade de pontos em `--line` com baixa
  opacidade. Sem gradiente.
- Barra de ferramentas superior única, com: layout (Horizontal, Vertical), filtros,
  centralizar, zoom. Sem o seletor "Detalhes da árvore" separado; detalhes
  abrem no painel lateral.
- **Nós:** 240×112, raio 4px, fundo `--surface`, borda 1px `--line`. Título com
  no máximo duas linhas e elipse depois disso; a linha de autor e data nunca é
  cortada no meio, então fica sempre fora da área de título. Conteúdo:
  tipo em `--text-xs` `--muted`, título em `--text-lg` peso 600, autor e data em
  mono `--muted`, status como StatusDot. Nó selecionado tem borda `--accent`.
  Nó descartado fica com texto `--muted`.
- **Conectores:** 1px `--line`, ortogonais. Só o caminho até o nó selecionado
  usa `--accent`.
- **Abrir e fechar ramos:** botão circular 24px no meio do vão, borda `--line`.
- **Criar:** ghost com `+ Solução` ou `+ Versão`, tracejado `--line`, texto `--muted`.
- **Painel de detalhes:** drawer à direita no desktop (360px), bottom sheet no
  mobile. Abas: Detalhes, Histórico, Hipóteses, Feedback. Histórico em lista
  cronológica com data em mono.
- **Legenda:** barra inferior discreta, com status e validação, texto `--text-xs`.
- **Minimapa:** só em telas pequenas, com viewport arrastável.

### Login

- Tela única centralizada, largura 380px no formulário. Sem painel de marca
  com lista de benefícios.
- Título "Entrar" e campo de busca de usuário. Com até 4 pessoas, lista simples
  com radio. Com mais de 4, combobox com busca e lista rolável.
- Usuário selecionado mostra nome e e-mail. Botão "Entrar" primário. Link
  "Criar usuário" secundário.
- Banner "Dados de demonstração" no topo do formulário quando aplicável.
- Documentação em link discreto no rodapé.
- Opcional: uma captura real do mapa em tamanho reduzido ao lado do formulário
  no desktop. Não usar ilustração.

### Sobre o Projeto

- Página de texto em coluna de 640px, tipografia de corpo, títulos de seção
  em 20px peso 600.
- Um único diagrama da árvore, com legenda curta abaixo. É a única imagem.
- Informações do projeto (origem, orientador, equipe) em tabela de duas
  colunas, sem ícone.
- Sem cards, sem grade de recursos, sem lista de check, sem banner full-bleed,
  sem reveal no scroll.

### Diálogos e formulários

- Criação de problema, equipe e usuário: diálogo centralizado, 480px, título
  curto, campos com label acima, rodapé com "Cancelar" secundário e ação
  primária à direita.
- Validação inline por campo ao sair do campo e ao enviar.
- Mutações sem optimistic update: o servidor manda o estado.
- Textos de ajuda só quando a decisão não for óbvia. Evitar frase de efeito.
  Exemplo: "Motivo fica registrado no histórico." em vez de "Todo problema é a
  raiz de uma nova árvore."

## Feedback de estado

- **Carregando tela inteira:** loader da marca. **Dentro de tela:** spinner inline
  ou skeleton de linhas da tabela, nunca tela em branco.
- **Vazio:** texto curto e uma ação ("Nenhum problema aberto. Criar problema").
- **Erro:** Banner com "Tentar de novo".
- **Sucesso:** toast curto no canto inferior direito, 4 segundos.

## Copy

- Verbos no imperativo e substantivos concretos.
- Frases de efeito saem. Substituições:
  - "Um brainstorm que se ramifica." → "Organize problemas, soluções e versões em árvore."
  - "Ideias que evoluem, decisões que permanecem." → "Acompanhe cada decisão do problema à versão final."
  - "Todo problema é a raiz de uma nova árvore." → "Descreva o problema. As soluções entram depois."
- Mantém-se o que é específico e útil: "Nada é apagado", "Feedback em cada nó aberto",
  "Por que este caminho existe? Fica registrado no histórico."
- Dados de usuário não são traduzidos. Todo texto de interface usa chave de i18n.

## Integrações que afetam o desenho

- **PWA:** manifest, service worker e ícones. Ícones da marca em `public/brand/`.
- **i18n runtime:** PT, EN, ES, FR em `core/i18n`, seletor no cabeçalho.
  `document.lang` e título da aba traduzidos. Textos com mais caracteres (FR, ES)
  não podem quebrar o layout da tabela: coluna de título com `text-overflow: ellipsis`.
- **Hash routing** (`withHashLocation`): recarregar qualquer rota não quebra. O
  servidor serve `/index.html` para `/*`.

## Acessibilidade

- Contraste mínimo WCAG AA em todo texto (4.5:1 no corpo, 3:1 em texto grande
  e componentes de interface).
- Teste de contraste obrigatório para `--muted` sobre `--surface` e `--surface-2`
  nos dois temas.
- Navegação por teclado em tabela, árvore (setas entre nós) e menus.
- Status nunca depende só de cor: sempre há rótulo de texto.
- Alvos de toque de 40px no mobile.

## Pendências de decisão

Estes itens foram propostos e ainda precisam de confirmação antes de virar regra:

- **Tema padrão:** claro ou escuro. Este guia assume escuro seguindo o sistema,
  mas o claro lê melhor em telas com muito texto.
- **Fonte final:** IBM Plex Sans é a proposta. Validar com a tela de problemas
  em PT-BR com acentos antes de trocar em todo o projeto.
- **Painel de membros:** fixo à direita (proposto) ou em aba.

## Do / Don'ts

- ✅ Usar tokens; ❌ cor, fonte, raio ou tamanho fora deles.
- ✅ Teal só em ação, seleção e foco; ❌ teal em título, rótulo ou borda decorativa.
- ✅ Status com texto e ponto; ❌ pílula colorida como padrão.
- ✅ Tabela e lista para dados repetidos; ❌ grade de cards com o mesmo peso.
- ✅ Ícone Lucide sem fundo; ❌ ícone dentro de caixinha tintada.
- ✅ Copy funcional; ❌ slogan em tela de produto.
- ✅ Animação de 120–180ms; ❌ reveal no scroll e efeitos de entrada.
- ✅ Reutilizar componentes do kit; ❌ duplicar padrão visual dentro da tela.
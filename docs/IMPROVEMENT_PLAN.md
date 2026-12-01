# Plano de melhoria 07: visual, intuitividade e qualidade

Gerado em 2026-11-27 a partir de uma crítica do Impeccable em duas avaliações isoladas (revisão
de design + detector/navegador), de uma auditoria técnica e de 52 capturas
(`yarn test:e2e:visual`, claro/escuro, 1440×900 e 390×844, perfil de exemplo restaurado).

- Saúde de design (Nielsen): **22/40, Aceitável**
- Auditoria técnica: **12/20, Aceitável**
- Checks verdes: `lint`, `type-check`, `style:check`, `i18n:check`, `deadcode`

A base é boa: tokens, papéis de cor, tipografia, linhas de deck com arte e o detalhe da carta
estão no nível certo. O que falta é **coerência de fluxo**. Montar um deck tem dois modos. Um
mesmo bloco tem dois "+" com significados diferentes. O trabalho não salvo fica desprotegido. No
celular, quatro dos seis fluxos principais terminam fora da tela. A assinatura visual ("só os
símbolos de mana têm cor") está diluída por cerca de sete sistemas de cor paralelos.

Os pacotes abaixo seguem a convenção de branches já usada (`ux/0x`, `feat/06x`). Cada um vira
uma PR para `staging`.

| Pacote | Tema | Tamanho | Fecha | Comando Impeccable |
| --- | --- | --- | --- | --- |
| 07a | Confiança e correções rápidas | P | P0 (mitigação), P1 de estado invisível, contraste | `harden` → `polish` |
| 07b | Trabalho no deck protegido | M | P1 de trabalho não salvo | `harden` |
| 07c | Primitivos de interface | M | Deriva de formulários, toasts, destrutivos | `extract` → `polish` |
| 07d | Um só fluxo de montar deck | G | P0, P1 de rascunho e modos | `shape` → `layout` → `clarify` |
| 07e | Celular de verdade | G | P1 de becos sem saída no celular | `adapt` |
| 07f | Marca própria e regra de cor | M | P1 de marcas registradas, P2 de cor | `quieter` |
| 07g | Análise e playtest enxutos | M | P2 de sobrecarga | `distill` → `polish` |
| 07h | Primeira execução, textos e atalhos | M | Ajuda, cópia, eficiência | `onboard` → `clarify` |

**Decisões (2026-11-27):**

- Escopo: o plano inteiro.
- Ordem: o fluxo de deck vem logo depois do 07a.
- Salvamento: automático, com o histórico de versões como desfazer.
- Marca: própria, no lugar dos símbolos da Wizards.

Ordem: 07a → 07b → 07d → 07c → 07e → 07f → 07g → 07h. O 07d puxa só os primitivos de que
precisa (`ConfirmDialog`, `Menu`). O 07c generaliza depois. O 07f pode correr em paralelo a
partir do 07c. Ao final: `/impeccable critique` e `/impeccable audit` de novo, e revisão das
capturas.

---

## 07a: Confiança e correções rápidas (P)

Correções pequenas, alto efeito, nenhuma decisão de produto pendente.

- **Faixa offline legível.** `src/components/ui/OfflineIndicator.tsx:9` usa `text-warning` sobre
  `bg-warning`, e o texto some. Trocar para `text-on-warning`. O app é offline-first e esse é o
  aviso mais importante dele.
- **Selo de Commander.** O ícone é `text-warning` sobre `bg-warning`
  (`src/components/card/CardItemStatusBadges.tsx:25-26`) e o selo cobre o nome da carta. Usar
  `text-on-warning`, tirar o selo da barra do nome e subir o texto de 10px para 12px.
- **Ícone "Inválido"** branco sobre `surface-3` no tema claro (`CardItemStatusBadges.tsx:48-50`).
- **Contador de vida.** Os botões de meia-tela cobrem o número no hover e no hover "grudado" do
  toque (`src/components/table/LifeCounter.tsx:78,82,89`). Dar `relative z-10` ao número.
  Trocar o número de jogadores ou a vida inicial zera a partida sem perguntar
  (`LifeCounter.tsx:196,210`). Confirmar quando houver partida em andamento.
- **Toast de erro que apaga o sucesso.** Quando a busca de tokens relacionados falha, o
  "adicionada" vira um "Failed to load related tokens" vermelho, e a pessoa lê que a adição
  falhou (`src/hooks/useDeckActions.ts:56-68`). Virar info ("Lightning Bolt adicionada. Os
  tokens carregam quando o Scryfall responder.") ou repetir em silêncio.
- **Undo da lixeira.** Remover um 4-of chama `remove` 4 vezes e o Undo devolve 1 cópia
  (`src/components/deck/DeckCardListItem.tsx:221-228`, `useDeckActions.ts:86-99`). Remover e
  desfazer a linha inteira de uma vez.
- **Mitigação do P0 (o redesenho completo fica no 07d).** O "+" de adicionar ao deck é
  `opacity-0 group-hover:opacity-100` sem `focus-within`
  (`src/components/card/CardItemHoverControls.tsx:27`). Com o teclado, o foco cai num botão
  invisível. Revelar também em `group-focus-within`, e dar nome visível e `aria-label` "Adicionar
  ao deck". No editor de duas colunas, esconder o stepper de coleção dos resultados.
- **Contraste e texto miúdo.**
  - `.stat-tile-label` usa `text-gray-400` cru, 2,7:1 em 14 usos (`src/style/components.css:341`).
    Trocar por `text-fg-muted`.
  - Placeholders com `placeholder:text-gray-400` (2,7:1), por exemplo
    `src/components/collection/CollectionManager.tsx:301`.
  - Trilho de impressões com 9px e 8px mais `opacity-80`
    (`src/components/card/CardDetailPrintsSidebar.tsx:111,115`), contador do grimório com 9px
    (`PlaytestLibraryGraveyard.tsx:82`), dica da mão com 9–10px (`PlaytestHand.tsx:183`).
  - Piso de 11px para rótulos e 12px para texto. Hoje há 69 `text-[10px]` e 65 `text-[11px]`.
    Adicionar um teto `tinyText` em `scripts/style-baseline.json`.
- **Movimento.** Trocar a curva com overshoot de `.animate-pop` (`src/index.css:153`) por
  `--ease-out`. Tirar o `animate-spin-slow` do ícone de banida (`CardItemStatusBadges.tsx:33`):
  um loop sem estado vivo atrás.
- **Pequenos bugs de texto.**
  - "Save deck (1 Cards)": usar a pluralização do i18next (`DeckManagerToolbar.tsx:181`).
  - Atalho `Ctrl+Shift+N` ("limpar deck") colide com a janela anônima do Chrome na web/PWA
    (`src/hooks/useShortcuts.ts:52`). Escolher outro, ou só pela paleta.
- **Fontes locais.** Inter e Crimson Pro vêm do Google Fonts (`src/index.html:10-12`, exceção de
  CSP em `electron/index.ts:32-42`). Offline, o app abre com a fonte de fallback, e cada abertura
  faz uma requisição ao Google. Empacotar os woff2 (por exemplo `@fontsource-variable/inter` e
  `@fontsource/crimson-pro`) e tirar os domínios do CSP.
- **Acessibilidade de anúncios.** Todo toast é `role="alert" aria-live="assertive"`
  (`src/components/ui/Toast.tsx:35`), então cada adição interrompe o leitor de tela. Sucesso e
  info usam `role="status"` (polite), e só erro fica em `alert`. As abas do desktop ganham
  `aria-current` (`src/components/layout/Header.tsx:44-73`).

**Aceite:** `yarn test:e2e` e `contrast.spec.ts` verdes. Nenhum texto abaixo de 11px no detector
(`impeccable detect --cdp`). As capturas de 01, 04, 09, 10 e 13 revisadas.

## 07b: Trabalho no deck protegido (M)

Hoje não existe estado "sujo". Só o rascunho (deck sem id) é persistido
(`src/store/useDeckStore.ts:226-230`): editar um deck salvo e recarregar a página perde tudo.
"Cancelar" e o × da faixa de edição descartam sem perguntar (`EditingDeckBanner.tsx:124-131`,
`DeckManagerToolbar.tsx:158-167`). "Editar" outro deck sobrescreve o rascunho
(`DeckManager.tsx:365-376`).

**Decidido: salvamento automático.** O deck existe desde a primeira carta e cada mudança vai
para o Dexie.

- **Autosave com debounce** (cerca de 500 ms), por `deckId`, na camada do store. Indicador
  discreto "Salvo" / "Salvando…" ao lado do nome do deck, com `aria-live="polite"`.
- **Histórico de versões como desfazer.** Criar um snapshot automático por sessão de edição e ao
  sair do deck, além dos snapshots manuais que já existem. "Restaurar versão" substitui
  "Cancelar". Definir o limite de snapshots por deck para não inchar o IndexedDB.
- **Somem da interface:** Salvar, Salvar como novo (vira "Duplicar deck" no menu do deck),
  Cancelar, Limpar rascunho e a faixa de edição com o ×.
- **Migração:** um rascunho existente vira um deck "Sem nome" no primeiro boot da versão nova. Os
  backups antigos continuam restauráveis (`ProfileMenuBackupSection`).
- **Atalhos:** `Ctrl+S` passa a forçar um snapshot com nome. Rever `useShortcuts.ts` e o item
  "save-deck" do `usePendingAction`.

**Aceite:**
- Um e2e que edita um deck, recarrega e encontra a edição.
- Um e2e que restaura uma versão anterior.
- Um e2e de migração do rascunho.
- Nenhum dado perdido ao fechar a janela no Electron.

## 07c: Primitivos de interface (M)

O sistema de botões existe, mas os formulários não. São 15 `<select>` nativos (Ordenar, Recentes,
Raridade, Coleção) com a aparência do navegador ao lado de dropdowns próprios ("View mode ▾",
"Grid ▾"). São 26 `<input>`, cada um com o seu foco (`ring-1`, `ring-2`, `outline`,
`border-warning`), e `src/style/forms.css` tem 9 linhas.

- Criar `Input`, `Select` (nativo estilizado, que mantém o teclado e o celular), `Field`
  (rótulo, ajuda e erro), `Menu` e `ConfirmDialog` em `src/components/ui/`, e migrar os usos.
- **Destrutivos em menus,** como pede o DESIGN.md: "Limpar" da coleção
  (`CollectionManager.tsx:192`) e "Limpar rascunho" (`DeckManagerToolbar.tsx:186-197`) saem das
  barras. Confirmações com verbo ("Apagar 15 cartas"), não um "Confirm" genérico.
- **Toast:** fila em vez de um único espaço que sobrescreve, sem a faixa lateral
  `border-l-4`, e sem `backdrop-blur` (o vidro fica só nos overlays).
- **Cards dentro de cards:** `.stat-tile` com borda e sombra dentro do painel do Deck Doctor
  dentro do painel de Análise dá três níveis. Os blocos de estatística ficam planos dentro de
  painéis.
- **Vidro fora de overlays:** `backdrop-blur` nos selos e controles de cada carta da grade
  (`CardItemStatusBadges.tsx`, `CardCollectionControls.tsx`, `CardItem.tsx`) cria uma camada de
  composição por carta. Tirar. Ganha desempenho e segue a regra.
- Novos tetos no style-check: `tinyText`, `rawSlate` (playtest) e `blurOutsideOverlay`.

## 07d: Um só fluxo de montar deck (G), fecha o P0

**O problema central.** Em cada resultado de busca, o "– N +" visível altera a **coleção**, e o
"adicionar ao deck" é um segundo "+" sem rótulo, que só aparece no hover. No editor de duas
colunas, o "– 1 +" parece quantidade no deck, mas mexe na coleção. Um deck novo é montado na aba
Busca, dentro de um "Rascunho" invisível com formato Freeform: cartas banidas não são marcadas
enquanto se monta. O nome e o formato só chegam no "Salvar". Editar um deck salvo abre outra
área de trabalho, de duas colunas.

- **"Novo deck"** pede nome e formato e abre o **mesmo** editor de duas colunas usado na edição.
  A legalidade passa a valer desde a primeira carta.
- **Bloco de carta no contexto de deck:**
  - Uma ação sempre visível e rotulada, "Adicionar".
  - Selo "No deck: N".
  - Posse só como selo de leitura ("Tenho 2"). A coleção é editada no detalhe da carta e na aba
    Coleção.
- **Quantidade ao adicionar:** Shift+clique adiciona 4, ou um stepper no detalhe da carta.
- **Feedback com nome:** toast "Adicionada a Burn (37)". O selo da aba "Meus decks 36" (que conta
  cartas, não decks) vira o nome do deck em edição, ou sai.
- **Cabeçalho do editor:** mostra o nome do deck (hoje mostra "36 Cards"), com o indicador de
  autosave do 07b. Não há mais botão Salvar.
- **Linguagem:**
  - "Cancelar" num deck aberto significa "fechar". Renomear para "Fechar deck".
  - O lápis de renomear duplica o "Editar". Tirar.
  - Grupos por tipo em ordem alfabética põem Terreno antes de Feitiço. Terrenos vão por último,
    como no jogo.
- As ações de linha (24px, verde, âmbar e vermelho em `src/style/utilities.css:91-111`) viram
  botões de ícone neutros de 32px, com `aria-label`. As zonas "M", "S" e "?" ganham nome
  (Principal, Reserva, Talvez).

**Aceite:**
- Um e2e de "novo deck → busca → adicionar ×4 → banida sinalizada → recarregar → deck intacto"
  sem passar pela aba Meus decks.
- Nenhum controle de coleção editável no contexto de deck.

## 07e: Celular de verdade (G)

Nas capturas em 390×844:

- **Abrir deck:** tocar num deck só o destaca. O corpo fica abaixo da lista. Editar e Playtest
  ficam atrás de um ≡ sem rótulo.
- **Playtest:** a barra de baixo (Comprar, Mulligan, Reiniciar) cai fora da tela, e a barra de
  abas do app vaza por baixo do modal.
- **Detalhe da carta:** "Adicionar ao deck" é o último elemento da folha, depois da legalidade, e
  o toast cobre o botão.
- **Coleção:** nenhuma carta acima da dobra. Os controles do cabeçalho quebram em três linhas,
  com um botão vazio que só tem "^".

O que fazer:

- **Abrir deck:** empurra uma tela de deck com barra fixa de ações (Editar, Playtest, Análise).
- **Playtest:** layout próprio, com barra fixa para o polegar (Comprar, Próximo turno, Mulligan),
  e só vida e turno no topo. Esconder a barra de abas sob o modal.
- **Folha da carta:** rodapé fixo "Adicionar a <deck>".
- **Coleção:** resumo e adição por código recolhidos por padrão, cartas na primeira tela, e o
  botão de filtros com rótulo.
- **Decisão:** uma quarta aba "Mesa" (contador de vida e registro de partidas) para o jogador com
  o celular na mesa. Hoje o contador fica a três toques, dentro do menu de perfil.

**Aceite:** os seis fluxos principais completos em 390×844 sem rolar para achar a ação primária.
O `e2e/responsive.spec.ts` cobre isso.

## 07f: Marca própria e regra de cor (M)

**Marcas registradas, contra o PRODUCT.md** ("Never use Wizards of the Coast trademarks as UI
decoration"):

- O logo do cabeçalho é o símbolo de Planeswalker (`src/assets/pw-logo.svg`, `Header.tsx:39`).
- O ícone do app e os ícones do PWA são o "M" de Magic (`resources/icon.png`,
  `src/assets/icons/pwa-*.png`). Isso é o que vai nos instaladores.
- A pilha do grimório no playtest usa o verso oficial da carta (`src/assets/card-back.jpg`).

O que fazer (decidido: marca própria):

- Uma marca própria em SVG, em tinta e latão, no mundo da forja e do binder. Gerar a partir dela
  `resources/icon.png`, `src/assets/icons/pwa-*.png` (incluindo a versão maskable) e o
  `favicon`.
- Um verso de carta "com sleeve" em tinta e latão.
- Atualizar o manifesto: `name` "MTG Deck Forge", e `theme_color` e `background_color` vindos
  dos tokens. Hoje são `#2563eb` (azul) e `#0f172a` (ardósia) em `vite.config.web.mts`.

**Cor (assinatura: só os símbolos de mana têm cor):**

- **Gráficos:**
  - A paleta dos gráficos é um sistema à parte, frio e azul (`src/style/variables.css:252-318`).
    `--chart-surface` `#fcfcfb` não é a `surface-1` `#fdfbf7`.
  - A rampa sequencial é azul.
  - O verde de status `#0ca30c` não é o `--color-success` `#2f7d4f`.
  - Superfícies e textos dos gráficos saem dos papéis neutros, e os status saem dos papéis de
    status.
  - Gráficos que não falam de cor usam uma rampa de tinta e latão.
- **Deck Doctor:** o anel e o "Solid" usam o azul da série 1 (`DeckDoctorPanel.tsx:109-111,189`).
  Desenhar em tinta com latão.
- **Playtest:**
  - Botões de vida em vermelho e verde, e brilho azul no total (`PlaytestControlBarTop.tsx:85-95`).
  - Cerca de 200 classes `slate-*` cruas nos componentes `playtest/`. No tema claro, Embaralhar,
    Invocar token e Reiniciar ficam com cara de primário (`PlaytestControlBarBottom.tsx:61-114`).
  - Mover para os papéis, com uma variante "mesa" se o feltro escuro for intencional.
  - `PlaytestParticles.tsx:32-33` usa hex soltos.
- **Brilhos:** de raridade, banida e restrita em `CardItem.tsx:115-124`, `cardItemImage.ts` e
  `DeckStackPlaymatCard.tsx:87-89`. Tirar.
- **Latão** só em seleção e foco. Títulos de painel e "Shopping list" voltam para `fg`. O ícone
  roxo de `ColorDistributionPanel.tsx:64` sai.
- **Imagem exportada do deck** (`src/utils/deckImage.ts`): ainda usa a paleta antiga, ardósia e
  azul. Passar para os tokens.

## 07g: Análise e playtest enxutos (M)

**Análise:**

- Hoje são 11 painéis em cards aninhados (`DeckStats.tsx:39-70`), com duas simulações que se
  sobrepõem (Deck Doctor e Playout). O DESIGN.md pede um gráfico principal por tela. O Deck
  Doctor vira o veredito único, e o resto vira evidência recolhida, com links "por quê".
- Conselhos em deck incompleto: "corte ~10 terrenos" num deck de 36/60. Esperar o mínimo do
  formato, ou rotular "com base em 36 de 60".
- Clicar numa barra mostra as cartas no fim da página, abaixo de Raridade (`DeckStats.tsx:73`).
  Abrir numa gaveta ao lado do gráfico.
- O cabeçalho fixo do deck é translúcido, e o conteúdo rolado aparece através dele. Deixar
  sólido.
- O registro de partidas sai do fim da Análise e vai para o cabeçalho do deck e para o fim do
  playtest ("Registrar esta partida?").

**Playtest:**

- Hoje são cerca de 14 controles em cima e 7 embaixo, com "Próximo turno" e "Desvirar tudo"
  repetidos. Uma barra só: "Próximo turno" é o primário e "Comprar" o secundário. Vidência,
  Vigiar, token, embaralhar e mulligan vão para um menu "Ações", e também para os atalhos.
- Os botões de vida têm 20px no desktop. Subir para 32px.
- O log em monoespaçado com hora ("[05:33:03 PM]") vira texto em Inter, organizado por turno.
- A dica de rodapé fala em "board" e outra fala em "battlefield". Unificar.

## 07h: Primeira execução, textos e atalhos (M)

**Primeira execução:** o app abre numa grade sem explicação, da consulta padrão `c>=1`
(`src/hooks/useCardSearch.ts:7`). Trocar por um estado inicial com Buscar, Começar um deck,
Importar lista e Restaurar backup, e uma linha dizendo que os dados ficam neste dispositivo. Hoje
isso está num tooltip de lâmpada, só no hover, que fala em "IndexedDB"
(`DeckManagerToolbar.tsx:83-90`).

**Textos:**

- "Mana value" em todo lugar. Hoje "Converted mana cost (CMC)" (`en.ts:104,268,317,543`) convive
  com "Mana value" (`en.ts:91`).
- Rótulos sem dois-pontos ("Card size:").
- "Maybeboard" escrito por extenso em vez de "?". "≥3 by T3" e "No-lander" explicados.
- As sugestões de "nenhum resultado" em linguagem comum, não em sintaxe do Scryfall
  (`CardSearch.tsx:221-246`).
- O avatar de pessoa sugere uma conta que não existe. Trocar por um ícone de ajustes.
- Códigos de coleção em maiúsculas em todo lugar: o binder mostra minúsculas
  (`CardItem.tsx:236-240`) e o detalhe mostra maiúsculas.
- O "Owned 8" (impressões) ao lado de "15 Total cards" precisa dizer o que conta.

**Eficiência:**

- A paleta de comandos encontra decks e cartas, e "Idioma" vira uma entrada só (hoje são 3 das
  13, `CommandPalette.tsx:146`).
- O overlay de atalhos lista todos os atalhos (hoje são 6).
- Adicionar o resultado em foco pelo teclado.

**Contador de vida:** ±5 com toque longo, nomes de jogador editáveis.

Todo texto novo entra em en, es e pt (`yarn i18n:check`).

---

## Fora de escopo e já bom (não mexer)

- **Linhas do deck com faixa de arte:** quantidade, nome, grupo e pip de mana, com a arte
  entrando pela direita.
- **Banners de validação e de cartas faltando:** um resumo em uma linha que expande.
- **Detalhe da carta:**
  - Trilho de impressões em vocabulário de binder.
  - Legalidade sempre com ícone e palavra.
  - No celular, o trilho vira chips.
- **Adicionar por código e número** na Coleção (`4 mh3 123`, Shift+Enter): o melhor fluxo do app.
- **Contador de vida no celular** com o jogador 1 girado.

## Verificação ao fim de cada pacote

1. `yarn lint:check && yarn type-check && yarn test && yarn style:check && yarn i18n:check`
2. `yarn test:e2e`
3. `yarn seed:profile` (uma vez), depois `yarn test:e2e:visual`. Comparar as capturas de
   `visual-results/` antes e depois.
4. `impeccable detect --json --changed`
5. Ao fim do 07h: `/impeccable critique` e `/impeccable audit` para medir de novo (base:
   22/40 e 12/20).

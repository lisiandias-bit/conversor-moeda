# Escuta: direção de arte, identidade e design system

> Feito com o Design Superpowers (`/creative` → Brand Architect, Palette Architect, Typography Director; `/design` → Layout Composer).
> Nível de maturidade no início: **L0**. Não havia DESIGN.md nem biblioteca, só tokens soltos no CSS. Este documento passa a ser a fonte de verdade, e `src/styles.css` implementa os tokens.

## 1. Marca

**Filosofia (o que a marca defende).** Quem viaja já sabe o preço na etiqueta. O que falta é saber o valor que chega na fatura. O Escuta existe para mostrar esse segundo número, sem letra miúda.

**Frase-tema:** *franco, calmo e preciso, como um extrato de banco que fala a sua língua.*

| O que a pessoa deve sentir | Como a interface entrega |
|---|---|
| Confiança ("esse número é real") | Total grande, em números tabulares, com o detalhamento do cálculo logo abaixo |
| Calma (está numa loja, com pressa) | Um único destaque por tela, fundo escuro sem ruído, nenhuma animação que chame atenção |
| Esperteza ("agora eu sei o que o banco cobra") | Taxas com nome e valor; o jargão fica recolhido em "Ajustar taxa do banco" |

**Arquétipo:** o Sábio, com um toque de Cara Comum. Explica sem falar de cima e soa como um amigo que entende de câmbio, não como um banco.

### Símbolo

Uma **etiqueta de preço com um sinal de igual** no lugar do furo, em verde-lima. O desenho diz a promessa: o preço da etiqueta, igual ao que vai para a fatura. Ele substitui o "⇄" genérico, que poderia ser de qualquer conversor.

- Arquivos: `src/components/Marca.tsx` (componente) e `public/favicon.svg`.
- Área de respiro mínima: 25% do lado do símbolo. Tamanho mínimo: 20 px.
- O símbolo nunca aparece em outra cor além de lima sobre `--lima-escuro`, e nunca é usado como ícone de ação.

### Voz

| Faça | Evite |
|---|---|
| "Você paga de verdade" | "Valor total estimado da operação" |
| "Taxa do banco (spread)" | só "Spread" |
| "Imposto fora da etiqueta" | "Sales tax" |
| Frases curtas, na segunda pessoa, em português do Brasil | Ponto de exclamação, emoji, "Ops!" |
| Erros que dizem o que fazer: "Digite um valor maior que zero." | "Valor inválido" |

O tom muda com o contexto, mas a voz é a mesma. Nos erros e no limite do assistente, a frase fica mais direta e sem piada.

## 2. Cor

O lima é a **cor da verdade**: só o total, a ação principal, o foco e o item selecionado podem usá-lo. Todo o resto fica em neutros esverdeados.

| Token | Valor | Papel | Contraste sobre `--fundo` |
|---|---|---|---|
| `--fundo` | `#080b09` | fundo da página | n/a |
| `--superficie` | `#121713` | painéis sólidos (seletor, dock) | n/a |
| `--vidro` / `--vidro-forte` | branco 5,5% / 9% | cartões e campos | n/a |
| `--texto` | `#f4f6f1` | texto principal | 18,6:1 ✅ |
| `--suave` | `#a3aaa0` | texto de apoio | 8,4:1 ✅ |
| `--apagado` | `#868d84` | legendas e rótulos de grupo | 5,6:1 ✅ (era 4,2:1 ❌) |
| `--lima` | `#c9f26b` | total, ação, foco, seleção | 15,2:1 ✅ |
| `--lima-escuro` | `#10150a` | texto sobre o lima | 14,9:1 sobre lima ✅ |
| `--lima-suave` / `--lima-borda` | lima 10% / 50% | fundo e borda do item selecionado | n/a |
| `--alerta` | `#ffb3a1` | erro (sempre junto com texto) | 11,2:1 ✅ |
| `--aviso` | `#f5c46b` | cotação offline ou de demonstração | 11,9:1 ✅ |

**Luz ambiente.** Três manchas desfocadas, em musgo e petróleo, ficam atrás de tudo. Elas dão profundidade sem competir com o conteúdo e nunca passam de 45% de opacidade.

## 3. Tipografia

- **Urbanist Variable** é a única família, porque o produto é uma ferramenta e não uma revista. A geometria arredondada conversa com o símbolo da etiqueta.
- Os valores em dinheiro usam sempre `font-variant-numeric: tabular-nums`, para que os dígitos não pulem enquanto a pessoa digita.
- Escala com razão 1,25 e base de 16 px:

| Papel | Tamanho | Peso | Altura de linha | Espaçamento |
|---|---|---|---|---|
| Legenda e rótulo de grupo | 12 px (0,75 rem), em maiúsculas | 750 | 1,3 | +0,08 em |
| Nota | 13,6 px (0,85 rem) | 500 | 1,5 | 0 |
| Corpo | 16 px | 500 | 1,5 | 0 |
| Título de bloco | 17,6 px (1,1 rem) | 700 | 1,25 | −0,01 em |
| Valor digitado | 32 a 45 px, com `clamp` | 700 | 1 | −0,03 em |
| Total ("Você paga") | 44 a 64 px, com `clamp` | 750 | 1 | −0,04 em |
| Hero | 40 a 72 px, com `clamp` | 750 | 1,02 | −0,045 em |

Nos inputs do celular a fonte nunca fica abaixo de 16 px, para o iOS não dar zoom na página.

## 4. Espaço, forma e camadas

- **Espaço:** base 4 (`--e1` 4 · `--e2` 8 · `--e3` 12 · `--e4` 16 · `--e5` 20 · `--e6` 24 · `--e8` 32 · `--e12` 48).
- **Raios** encaixados, onde o de dentro é o de fora menos o recuo: cartão 24 → campo 16 → botão interno 12. As pílulas usam 999.
- **Alvos de toque:** no mínimo 44 × 44 px. As opções do seletor têm 52 px.
- **Camadas:** `--z-elevado` 30 · `--z-popover` 40 · `--z-dock` 50 · `--z-folha` 60.

## 5. Movimento

- Curva `--curva` (saída rápida, sem quique), com `--rapido` 160 ms para micro-interações e `--medio` 240 ms para painéis.
- Anima só `transform` e `opacity`.
- Com `prefers-reduced-motion`, nada se move; só a opacidade muda.
- O dinheiro não quica: nada de mola nem de exagero em total ou cotação.

## 6. Componentes

| Componente | Arquivo | Estados |
|---|---|---|
| Marca | `Marca.tsx` | n/a |
| Campo de valor (moeda + valor) | `CustoReal.tsx`, `MultiMoedas.tsx` | vazio, foco, inválido |
| Seletor de moeda (combobox com busca) | `SeletorMoeda.tsx` | fechado, aberto, buscando, sem resultado; vira folha de baixo no celular |
| Bandeira | `Bandeira.tsx` | imagem; sem imagem, mostra as letras do código |
| Tiles de pagamento (radiogroup) | `Pagamento.tsx` | normal, hover, selecionado (borda lima com ✓) |
| Chips de imposto | `CustoReal.tsx` | normal, selecionado |
| Ajuste recolhível | `Pagamento.tsx` (`.ajuste`) | fechado, aberto |
| Cartão "Você paga" | `CustoReal.tsx` | vazio (com dica), com valor |
| Extrato | `CustoReal.tsx`, `MultiMoedas.tsx` | linhas, ação de adicionar, remover |
| Dock do assistente | `Assistente.tsx` | recolhido (barra), aberto (painel), carregando, erro, limite |

## 7. Layout

- **Celular (até 900 px):** uma coluna na ordem valor → resultado → pagamento → imposto. O assistente fica numa barra fixa embaixo e respeita a área segura do aparelho.
- **Desktop:** os controles ficam à esquerda e o resultado à direita, fixo enquanto a página rola (`position: sticky`). O conteúdo tem no máximo 1120 px.
- O assistente é sempre a última camada da página e nunca cobre o total enquanto está recolhido: o `body` reserva 96 px embaixo para ele.

## 8. Como evoluir

- Nova cor ou tamanho: primeiro crie o token aqui e em `:root`, depois use. Nada de hex solto nos componentes.
- Componente novo: confira antes se um dos componentes da tabela acima, com outra variação, já resolve.
- Os pontos já resolvidos da crítica de UX (`01-critica.md`) estão marcados lá.

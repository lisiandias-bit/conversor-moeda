# Design System: Escuta

Resumo no formato da skill Taste. O detalhe completo (marca, tokens, componentes) está em `docs/design/02-design-system.md`, e os valores estão em `:root` de `src/styles.css`.

## 1. Tema visual e atmosfera
Extrato bancário noturno: fundo verde quase preto, luz ambiente de musgo e petróleo desfocada ao fundo e um único ponto de cor, o lima, sobre o número que importa.
Densidade 5 ("app do dia a dia"), variação 6 (assimétrico sem caos), movimento 4 (contido, porque é dinheiro).

## 2. Paleta e papéis
- **Musgo Noturno** (#080b09): fundo da página, nunca preto puro
- **Superfície Fechada** (#121713): seletor e painel do assistente
- **Vidro Fosco** (rgba 255 · 5,5% e 9%): cartões e campos
- **Papel Claro** (#f4f6f1): texto principal
- **Líquen** (#a3aaa0): texto de apoio
- **Pedra** (#868d84): legendas e rótulos de grupo
- **Lima da Verdade** (#c9f26b): o único acento. Só no total, na ação principal, no foco e na seleção
- **Tinta de Folha** (#10150a): texto sobre o lima
- **Pêssego** (#ffb3a1) e **Mel** (#f5c46b): erro e aviso, sempre com texto junto

## 3. Tipografia
- **Display e corpo:** Urbanist Variable. Títulos com espaçamento apertado (−0,045 em) e hierarquia por peso e cor
- **Números:** a mesma família com `tabular-nums`, para os dígitos não pularem
- **Banido:** Inter, serifas genéricas, texto em degradê

## 4. Componentes
- **Etiqueta inline:** a etiqueta de preço aparece dentro do título, na altura da letra, com a mesma forma do símbolo da marca
- **Botões e tiles:** chapados, com `scale(.97)` ao tocar, sem brilho externo. O selecionado ganha borda lima e um ✓, não um fundo lima
- **Cartão "Você paga":** o único elemento que pode ter a luz lima no canto
- **Campos:** rótulo em cima e erro embaixo. O foco deixa a borda lima
- **Carregando:** esqueleto com as mesmas proporções da calculadora, sem spinner
- **Vazio:** uma dica que diz o que fazer, e não "R$ —"

## 5. Layout
CSS Grid com áreas nomeadas. No desktop, os controles ficam à esquerda e o resultado fixo à direita. No celular, uma coluna na ordem valor → resultado → pagamento → imposto. O assistente fica numa barra fixa embaixo e respeita a área segura do aparelho. Conteúdo com no máximo 1120 px.

## 6. Movimento
Curva `cubic-bezier(.2, .8, .2, 1)` com 160 ms e 240 ms, animando só `transform` e `opacity`. O extrato entra linha a linha, com 40 ms de intervalo, e os painéis sobem de baixo. Com `prefers-reduced-motion`, tudo fica parado.

## 7. Anti-padrões (proibidos)
Emoji como ícone · Inter · preto puro · brilho neon ou sombra externa colorida · roxo ou azul "de IA" · degradê em título · mais de um acento · três cartões iguais lado a lado · números inventados apresentados como reais · jargão sem explicação ("spread" sozinho) · "Elevate", "Seamless", "Next-Gen" · setas ou "role para baixo" · spinner genérico.

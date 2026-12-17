# Escuta: crítica de UX/UI (checkup completo)

Avaliação do produto no ar (versão do PR #2) em desktop (1440×900) e celular (375×812). Cada achado cita o princípio violado, a gravidade (0 a 4, escala de Nielsen) e a correção proposta.

## Contexto

- **Quem usa:** brasileiro em viagem ou planejando uma, quase sempre no celular. Muitas vezes está numa loja, com uma etiqueta na mão.
- **Tarefa principal:** descobrir quanto um preço em moeda estrangeira vai custar na fatura e decidir se compra.
- **Postura do produto:** **transitória**. Abre, digita, lê o número e fecha, em segundos. O design tem que favorecer a entrada rápida e uma resposta gigante e clara.

## Teste dos 5 segundos

- **Do que se trata?** Fica claro: "Quanto custa de verdade?".
- **Ação principal?** No celular, o primeiro bloco grande é o resultado vazio ("R$ —"). O campo de preço só aparece depois de rolar. **Não fica claro onde começar.**
- **Onde eu clicaria?** Nas abas, ou no tile lime "Espécie" (o elemento mais chamativo da tela), que não é a ação principal.

## Achados por gravidade

### Gravidade 4: impede a tarefa

| # | Problema | Princípio | Correção |
|---|---|---|---|
| 1 | Só existem 5 moedas. Quem vai ao Chile, Japão ou México não consegue usar o app. | H2, adequação à tarefa | Listar todas as moedas que a fonte de cotação fornece (cerca de 160). A chamada à API continua sendo uma só, sem custo extra. |
| 2 | A seleção por botões-pílula não escala além de 6 ou 7 opções. | Hick, Miller, escolhas demais | Seletor com busca (combobox) por código, nome da moeda **e país** ("japão" encontra JPY), sem diferenciar acentos. Moedas recentes e populares aparecem no topo. |

### Gravidade 3: grande dificuldade

| # | Problema | Princípio | Correção |
|---|---|---|---|
| 3 | O assistente está escondido numa terceira aba, que esconde a calculadora. Perguntar algo faz o usuário perder o contexto do cálculo. | Jakob (apps de IA e de chat põem a caixa de mensagem embaixo), postura, memória de trabalho | Barra de pergunta **fixa embaixo da tela**, sempre visível. Ao enviar ou tocar, abre um painel por cima (bottom sheet no celular, painel lateral ou inferior no desktop) que pode ser recolhido sem perder a conversa. |
| 4 | No celular, o resultado vazio ocupa a primeira tela, e o hero toma metade dela. | Hierarquia visual, falso fundo | Hero compacto. Primeiro vem o **campo de valor com o seletor de moeda colado**; o resultado aparece logo abaixo, só quando há número. Na versão vazia, mostrar uma dica curta em vez de "R$ —". |
| 5 | Na lista "Várias moedas", mostrar 160 moedas seria ilegível. | Miller, sobrecarga | Lista com as **moedas escolhidas pelo usuário** (padrão: USD, EUR, GBP, ARS), mais um "+ Adicionar moeda" que usa o mesmo seletor com busca. Cada item pode ser removido. |

### Gravidade 2: problema menor

| # | Problema | Princípio | Correção |
|---|---|---|---|
| 6 | A moeda e o valor ficam em blocos separados (pílulas em cima, campo embaixo). | Proximidade, Jakob (Wise e Revolut juntam os dois) | Campo único: `[🇺🇸 USD ▾] 120,00`. |
| 7 | O tile selecionado em lime é o elemento mais forte da tela e compete com o total. | Von Restorff, pontos focais concorrentes | O preenchimento lime fica reservado ao total e à ação principal. A seleção vira contorno ou fundo sutil mais um ícone de check. |
| 8 | "Spread" é jargão, e o slider fica sempre aberto. | H2, revelação progressiva | Rótulo "Taxa do banco no câmbio (spread)" e slider recolhido em "Ajustar taxas" (para o intermediário que quer conferir). |
| 9 | Os atalhos de imposto não dependem da moeda (mostram "EUA · média 7%" e "Flórida 7%" até para euro). | Projetar para o provável, consistência | Os atalhos passam a depender da moeda: USD mostra estados americanos, CAD mostra províncias, as demais mostram "Já incluso no preço" (VAT/IVA). O slider continua para "Outro". |
| 10 | O chat não tem "Nova conversa" e não mostra o limite de uso. | H3 controle, H1 visibilidade | Botão "Nova conversa" no painel. Mensagem de limite amigável (já existe no servidor). |
| 11 | As abas usam `aria-pressed` em vez de `tablist`. | H4 padrões, acessibilidade | Usar o padrão de tabs do WAI-ARIA. |

### Gravidade 1: cosmético

| # | Problema | Princípio | Correção |
|---|---|---|---|
| 12 | O selo de cotação e o rodapé têm texto pequeno com contraste baixo. | Contraste WCAG AA | Subir o contraste para pelo menos 4,5:1. |
| 13 | A marca "⇄" é um caractere de texto, não um símbolo próprio. | Identidade | Criar um símbolo próprio na etapa de direção de arte. |

## O que funciona e deve ficar

- O extrato com cada parcela (câmbio, imposto, spread, IOF) é transparente e gera confiança.
- A resposta da IA sempre traz o cartão de cálculo para conferir.
- Os números são grandes e legíveis, e o modo offline guarda a última cotação.

## Prioridade de implementação

1. Moedas completas com seletor de busca (1, 2, 5, 6).
2. Assistente fixo embaixo (3, 10).
3. Hierarquia no celular e foco no total (4, 7).
4. Ajustes de rótulos, impostos por moeda e acessibilidade (8, 9, 11, 12).
5. Direção de arte e símbolo (13).

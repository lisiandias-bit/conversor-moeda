# Critique de arquitetura da informação e UX writing

Escuta, dezembro de 2026. Avaliação do app em produção depois dos PRs #6 e #7, numa tela de 375 px.

## Contexto

- **Quem usa:** viajante com o celular na mão, muitas vezes dentro da loja, com pressa e às vezes sem internet.
- **Tarefa principal:** "quanto isto custa de verdade na minha moeda?". As outras vêm depois: quanto rende o dinheiro que levo, quanto já gastei.
- **Postura:** transitória (segundos a minutos). A ferramenta precisa estar à vista e a resposta precisa vir sem rolar.

## Primeira impressão (5 segundos)

O título explica bem o propósito. O que pesa é o que vem antes da ferramenta: título, subtítulo, "Sua moeda", PT/EN e "Instalar o app" ocupam 450 px. O campo de preço começa só na metade da tela.

## Achados, do mais grave ao menos grave

| # | Achado | Princípio | Gravidade | Correção |
|---|---|---|---|---|
| 1 | As abas dizem quantidade ("Uma compra", "Várias moedas"), não a pergunta que a pessoa quer responder. A segunda aba se chama "Várias moedas" mas abre com o título "Quanto rende o seu dinheiro". | H2 (linguagem do usuário), H4 (o título da página deve bater com o rótulo clicado), especificidade do rótulo | 3 | Abas nomeadas pela pergunta: **Quanto custa**, **Quanto rende**, **Gastos**. |
| 2 | A forma de pagamento muda o resultado, mas o bloco "Como você vai pagar?" fica a 1.729 px, três telas abaixo do total. E a escolha existe em dobro: "Qual forma sai mais barato?" (1.218 px) também troca a forma. | Proximidade, H4 (um controle por decisão), H6 (reconhecer em vez de lembrar), excise de navegação | 3 | Um só bloco "Como você vai pagar?", logo abaixo do total, com o valor final de cada forma e o selo "mais barato". |
| 3 | "Imposto fora da etiqueta" muda o preço de partida, mas é o último bloco da página (2.028 px). Nos EUA, quem não rola até o fim vê um total errado. | H5 (prevenção de erro), posição serial | 3 | O imposto passa a fazer parte da etiqueta: fica logo abaixo do preço, compacto. |
| 4 | O mesmo objeto tem três nomes: aba "Viagem", botão "Guardar na viagem", vazio "Nenhum gasto guardado", título "Total da viagem", link "Ver gastos". | H4, vocabulário controlado | 2 | Um nome só: a coleção é **Gastos** e cada item é uma **compra**. "Adicionar aos gastos", "Total gasto", "Ver gastos". |
| 5 | A aba de gastos é um bom lugar: é um destino com conteúdo próprio, e o contador na aba mostra o estado (H1). O problema era o rótulo: "Viagem" não diz o que tem dentro nem é uma tarefa. | Rótulo descreve o conteúdo | 2 | Manter como terceira aba, com o nome "Gastos". |
| 6 | PT/EN no topo dá peso de ferramenta a algo que se escolhe uma vez. Além disso, trocar o idioma por script na mesma URL contraria a orientação do Google. | H8 (minimalismo), Jakob (idioma fica no rodapé na maioria dos sites), Google Search Central | 2 | Idioma vira link no rodapé, com o nome de cada língua nela mesma ("Português", "English"). Cada idioma tem a sua URL. |
| 7 | "Instalar o app" aparece no meio do hero, disputando atenção com a ferramenta. É uma ação de uma vez só. | Hierarquia visual, Von Restorff | 2 | Botão discreto no topo, ao lado da cotação. |
| 8 | O botão "Guardar na viagem" aparece antes de a pessoa escolher como vai pagar. Se ela trocar a forma depois, o gasto já foi guardado com a anterior. | Ordem do fluxo, H5 | 2 | Ordem: total → como vai pagar → adicionar aos gastos → como a conta é feita → comparar com o preço em casa. |

## Idioma: o que o Google recomenda

Fonte: Google Search Central, "Managing multi-regional and multilingual sites" e "Localized versions of your pages".

- **Uma URL por idioma.** O Google recomenda URLs diferentes para cada versão de idioma. Trocar o idioma por cookie ou script na mesma URL atrapalha a indexação.
- **Não redirecionar sozinho.** "Avoid automatically redirecting users from one language version". Também não usar o IP para decidir o idioma. O robô do Google acessa dos EUA e sem idioma de navegador, então não veria a outra versão.
- **Links entre as versões.** Toda página deve ter links para as outras versões de idioma, e as versões se ligam com `hreflang`.
- **`x-default`.** É a versão para quem não tem nenhum dos idiomas disponíveis no navegador.

Como fica no Escuta:

- `/` é a versão em português e `/en/` é a versão em inglês. Cada uma tem o seu HTML, com `lang`, título, descrição e `hreflang` próprios. O `x-default` aponta para o inglês, a língua que mais gente lê entre quem não fala português.
- **Ninguém é redirecionado** e não há aviso de idioma no topo: a troca é só pelo rodapé.
- A troca de idioma fica no rodapé, como link.
- A moeda de casa continua vindo do idioma e da região do aparelho (en-IN → rúpia), nunca do IP, e pode ser trocada em "Sua moeda".
- Cada versão tem o seu manifesto de app instalável, para que o app instalado a partir de `/en/` abra em inglês.

## Nova estrutura

```
Topo: Escuta · cotação do dia · Instalar
Título: Quanto custa US$ 120 de verdade?
Sua moeda: [BRL]

[ Quanto custa | Quanto rende | Gastos (3) ]

Quanto custa
  Preço na etiqueta: [USD] [120] [câmera]
    Imposto que não está na etiqueta: Sem imposto · Flórida 7% · … · Outro valor
  Você paga de verdade: R$ 710,42
  Como você vai pagar? Crédito R$ 710 · Conta global R$ 690 (mais barato) · Espécie R$ 701
    Ajustar taxas do banco
  [Adicionar aos gastos]
  Como a conta é feita (câmbio, imposto, spread, IOF)
  Comparar com o preço em casa

Quanto rende
  Quanto você tem: [BRL] [1.000]
  Suas moedas: USD, EUR, GBP, JPY, + adicionar
  Como você vai pagar?

Gastos
  Total gasto · quanto foi só de taxas · por moeda
  Compras, com remover e desfazer

Rodapé: aviso legal · Português · English
Assistente fixo embaixo
```

## Revisão 2: navegação no celular e o preço em casa

**Navegação.** O Escuta é usado como app (instalado, com 3 destinos principais). Para esse caso, o padrão de mobile é uma barra de abas fixa embaixo, com ícone e nome e 56 px de altura, em vez de abas no meio da página. No celular:

- a barra tem **Quanto custa**, **Quanto rende**, **Gastos** e, no fim, **Assistente**;
- o assistente virou um item da barra (abre a conversa por cima), porque duas faixas fixas embaixo (a pergunta e as abas) ocupariam cerca de 130 px da tela;
- ao trocar de aba, a tela volta ao topo, como num app;
- no desktop nada muda: abas em pílula e a barra de pergunta do assistente à vista.

**"Comparar com o preço em casa".** Estava solto no fim da página, separado do número que ele compara. Virou a pergunta **"E em casa, quanto custa?"** dentro do cartão do total: a pessoa vê o total e, logo abaixo, onde compensa comprar.

## Revisão 3: nomes das features (UX writing)

Critérios: rótulo curto (cabe na barra de baixo), na palavra que o viajante usa, dizendo o que ele ganha e não a mecânica, e o mesmo termo em todo lugar.

| Antes | Agora | Em inglês | Por quê |
|---|---|---|---|
| Quanto custa | **Preço real** | Real price | É a promessa do app: o título pergunta "Quanto custa… de verdade?" e "real" avisa que já tem taxas e imposto. |
| Quanto rende | **Câmbio** | Exchange | É a palavra do viajante para trocar dinheiro. A tela responde "Quanto você recebe", e a coluna de resultado se chama "Você recebe". |
| Gastos | **Minha viagem** | My trip | Diz de quem é e o que guarda. O botão vira "Adicionar à viagem" e o total, "Total gasto na viagem". |

Ajustes de layout da mesma revisão:
- **Desktop:** o Preço real virou duas colunas independentes (o que a pessoa informa | o resultado). Antes as linhas da grade se acoplavam e abriam um buraco embaixo do preço.
- **Celular:** respiro entre "Sua moeda" e a tela da aba, e o topo respeita a barra de status do iPhone no app instalado.

## Revisão 4: onde fica "Sua moeda"

"Sua moeda" é uma preferência (vale para o app todo e quase nunca muda), não um passo da tarefa.

| Achado | Princípio | Gravidade | Mudança |
|---|---|---|---|
| O seletor ocupava a área nobre abaixo do título, competindo com a tarefa. | H8, hierarquia visual | 2 | Saiu de baixo do título e foi para o topo, como um chip compacto ao lado do status da cotação (padrão de moeda/região no cabeçalho). |
| No Câmbio, o "BRL" do campo parecia botão, mas não fazia nada. | Similaridade, affordance | 2–3 | Virou o mesmo seletor: tocar ali troca a mesma preferência do topo. |
| Remover de vez esconderia um erro de detecção (ex.: iPhone em inglês mostrando dólar). | H1, H3 | — | O controle continua sempre visível em todas as abas. |

No celular, o status da cotação fica curto ("Hoje", "Offline", "Demo") e "Instalar" vira só o ícone, para o topo caber em 375 px.

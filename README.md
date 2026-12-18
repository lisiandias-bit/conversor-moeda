# Escuta · Câmbio de verdade

O Escuta mostra quanto uma compra no exterior custa **de verdade** na sua moeda: o preço da etiqueta, mais o imposto que não está nela, mais o spread do banco e o IOF ou a taxa do cartão.

## Links

| | |
|---|---|
| **App no ar** | https://conversor-moeda-escuta.netlify.app (em inglês: [/en/](https://conversor-moeda-escuta.netlify.app/en/)) |
| **Pitch em vídeo (30 s)** | [Assistir no Google Drive](https://drive.google.com/file/d/1r9KRXLwR-f9VGx4caqUYAIkqHoCtwKKC/view): o problema, a solução e a demonstração do app, com narração |
| **Motion design (35 s)** | [Assistir no Google Drive](https://drive.google.com/file/d/15mKWN0BbR9TZw5aMlN_wLT_fYhHJDfeM/view): apresentação visual do app, com as interações, o assistente e as versões web e celular |
| **Pasta com os vídeos** | [Google Drive](https://drive.google.com/drive/folders/18JUh0aNVVPr-_5M8FmWrvFNKCW8C6yfG?usp=drive_link) |

## O problema

Na loja, a pessoa vê "US$ 120" e converte de cabeça pela cotação do jornal. Na fatura chega bem mais. A diferença vem de três lugares que ninguém soma na hora:

1. **Imposto fora da etiqueta:** nos EUA, o sales tax só aparece no caixa.
2. **Spread do banco:** a cotação do cartão é pior que a comercial.
3. **IOF** (no Brasil) ou **taxa de compra no exterior** (nos outros países).

Os conversores comuns mostram só a cotação comercial. O Escuta mostra o número que vai para a fatura, e qual forma de pagamento sai mais barata.

## O que o app faz

| Área | Para quê |
|---|---|
| **Preço real** | Digita (ou fotografa) o preço da etiqueta e vê o total na sua moeda, com imposto local, spread e IOF. Compara crédito, conta global e espécie, e diz se compensa mais comprar lá ou em casa. |
| **Câmbio** | Digita um valor na sua moeda e vê quanto ele vira em várias moedas, já descontadas as taxas. Serve para decidir quanto levar ou trocar. |
| **Minha viagem** | Guarda as compras da viagem e mostra o total gasto, quanto foi só de taxas e o gasto por moeda. Fica só no aparelho. |
| **Assistente** | Pergunta em linguagem natural, por texto ou voz: "um tênis de US$ 120 em Miami no crédito sai mais barato que R$ 850?". A IA só interpreta a pergunta; as contas são do mesmo motor da tela. |

Também:

- **Qualquer moeda de casa:** cerca de 160 moedas. O IOF só aparece para quem usa o real; os outros ajustam a taxa do cartão.
- **Português e inglês**, cada um no seu endereço (`/` e `/en/`), seguindo as recomendações do Google para sites multilíngues.
- **Funciona sem internet:** é um app instalável (PWA). A última cotação fica salva no aparelho.
- **Medição de uso anônima:** contadores por semana, sem cookies e sem identificar ninguém.

## Como usar

1. Abra https://conversor-moeda-escuta.netlify.app no celular.
2. Confira a sua moeda no topo da tela (o chip com a bandeira). Ela vem do idioma e da região do aparelho, e pode ser trocada a qualquer momento.
3. Em **Preço real**, escolha a moeda da etiqueta e digite o preço. Se houver imposto fora da etiqueta, escolha o lugar.
4. Veja o total em destaque e, logo abaixo, quanto sai em cada forma de pagamento.
5. Toque em **Adicionar à viagem** para guardar a compra em **Minha viagem**.
6. Para instalar como app: no iPhone, abra no Safari, toque em Compartilhar e depois em **Adicionar à Tela de Início**. No Android, use o botão **Instalar** do próprio app.

## Como rodar no seu computador

Precisa do Node.js 20 ou mais recente.

```bash
npm install
npm test          # 101 testes do motor de cálculo, das funções e da medição
npm run dev       # abre o app com uma cotação de demonstração
```

Para usar a cotação real, o assistente e a leitura de foto localmente, rode com o Netlify CLI e as variáveis abaixo num arquivo `.env` (que não vai para o Git):

```bash
npx netlify dev
```

## Publicar na Netlify

O `netlify.toml` já tem o build (`npm run build`, pasta `dist`) e os caminhos das funções. No painel da Netlify, em **Project configuration → Environment variables**, crie:

| Variável | Para quê | Obrigatória |
|---|---|---|
| `EXCHANGERATE_KEY` | Chave do exchangerate.host. A cotação fica 12 h em cache no servidor. | Sim |
| `OPENAI_API_KEY` | Assistente e leitura de foto da etiqueta. | Para a IA |
| `OPENAI_MODEL` | Modelo da OpenAI. Padrão: `gpt-5.4-mini`. | Não |
| `METRICAS_CHAVE` | Senha para ver `/api/metricas`. Sem ela, a página responde 404. | Não |

As chaves ficam só no servidor e nunca chegam ao navegador.

## Como o código está organizado

Vite + React + TypeScript no front-end, Netlify Functions e Netlify Blobs no servidor, Vitest nos testes.

| Caminho | Conteúdo |
|---|---|
| `src/lib/config.ts` | Alíquotas de IOF, spreads sugeridos e impostos locais. **Atualize aqui quando a lei mudar.** |
| `src/lib/custoReal.ts`, `comparar.ts` | Motor de cálculo (funções puras, com testes). |
| `src/lib/ferramentas.ts` | Ferramentas de cálculo que a IA pode chamar. |
| `src/lib/i18n.ts` | Todos os textos, em português e inglês. |
| `src/components/` | Telas: Preço real, Câmbio, Minha viagem, Assistente. |
| `netlify/functions/cotacoes.ts` | Busca e guarda em cache as cotações. |
| `netlify/functions/assistente.ts`, `etiqueta.ts` | Conversa com a OpenAI e leitura de foto, com limite de 15 usos por hora. |
| `netlify/functions/evento.ts`, `metricas.ts` | Medição de uso anônima e a tabela por semana. |
| `docs/design/` | Crítica de design, design system e decisões de arquitetura da informação. |

## Limites conhecidos

- As alíquotas de IOF e os impostos locais estão fixos em `src/lib/config.ts` e precisam ser revistos quando a lei mudar.
- O spread varia por banco. O app usa um valor sugerido que a pessoa pode ajustar.
- O assistente e a leitura de foto precisam de internet e usam créditos da OpenAI.

# Escuta · Câmbio de verdade

Conversor de moedas para o viajante brasileiro: mostra quanto uma compra no exterior custa **de verdade** em reais, com IOF, spread do banco e imposto local.

## MVP

- **Custo real de uma compra:** preço da etiqueta + imposto local (Sales Tax/VAT) + spread + IOF por forma de pagamento, com comparação com o preço no Brasil.
- **Várias moedas:** quanto R$ X rende em USD, EUR, GBP, ARS e CAD, na cotação comercial e já com as taxas.
- **Cotação em cache:** no máximo duas chamadas à API por dia no servidor; a última cotação fica salva no aparelho e funciona sem internet.
- **Assistente de compras:** perguntas em linguagem natural ("tênis de US$ 120 em Miami no crédito sai mais barato que R$ 850?"). A IA só interpreta a pergunta; as contas são feitas pelo mesmo motor da tela, com as cotações e os spreads do usuário.

## Stack

Vite + React + TypeScript no front-end, Netlify Functions no back-end e Vitest para os testes.

| Pasta | Conteúdo |
| --- | --- |
| `src/lib/config.ts` | Alíquotas de IOF, spreads sugeridos e impostos locais. **Atualize aqui quando a lei mudar.** |
| `src/lib/custoReal.ts` | Motor de cálculo (funções puras, com testes). |
| `src/components/` | Telas. |
| `src/lib/ferramentas.ts` | Ferramentas de cálculo que a IA pode chamar. |
| `netlify/functions/assistente.ts` | Conversa com a OpenAI e executa as ferramentas. |
| `netlify/functions/cotacoes.ts` | Busca e guarda em cache (12 h) as cotações do exchangerate.host (plano Free: 100 chamadas/mês). |

## Rodar localmente

```bash
npm install
npm test          # testes do motor de cálculo
npm run dev       # interface com cotação de demonstração
npx netlify dev   # interface + função com cotação real (requer EXCHANGERATE_KEY)
```

## Deploy na Netlify

Configure as variáveis de ambiente (Site configuration → Environment variables), com escopo **Functions**:

- `EXCHANGERATE_KEY`: chave do exchangerate.host.
- `OPENAI_API_KEY`: chave da OpenAI, usada pelo assistente.
- `OPENAI_MODEL` (opcional): modelo da OpenAI; padrão `gpt-5.4-mini`.

 O `netlify.toml` já define build, pasta publicada e funções.

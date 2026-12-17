# Escuta · Câmbio de verdade

Conversor de moedas para o viajante brasileiro: mostra quanto uma compra no exterior custa **de verdade** em reais, com IOF, spread do banco e imposto local.

## MVP

- **Custo real de uma compra:** preço da etiqueta + imposto local (Sales Tax/VAT) + spread + IOF por forma de pagamento, com comparação com o preço no Brasil.
- **Várias moedas:** quanto R$ X rende em USD, EUR, GBP, ARS e CAD, na cotação comercial e já com as taxas.
- **Cotação em cache:** no máximo duas chamadas à API por dia no servidor; a última cotação fica salva no aparelho e funciona sem internet.
- Próximo passo: assistente em linguagem natural que usa o mesmo motor de cálculo.

## Stack

Vite + React + TypeScript no front-end, Netlify Functions no back-end e Vitest para os testes.

| Pasta | Conteúdo |
| --- | --- |
| `src/lib/config.ts` | Alíquotas de IOF, spreads sugeridos e impostos locais. **Atualize aqui quando a lei mudar.** |
| `src/lib/custoReal.ts` | Motor de cálculo (funções puras, com testes). |
| `src/components/` | Telas. |
| `netlify/functions/cotacoes.ts` | Busca e guarda em cache (12 h) as cotações do exchangerate.host (plano Free: 100 chamadas/mês). |

## Rodar localmente

```bash
npm install
npm test          # testes do motor de cálculo
npm run dev       # interface com cotação de demonstração
npx netlify dev   # interface + função com cotação real (requer EXCHANGERATE_KEY)
```

## Deploy na Netlify

Configure a variável de ambiente `EXCHANGERATE_KEY` (Site configuration → Environment variables). O `netlify.toml` já define build, pasta publicada e funções.

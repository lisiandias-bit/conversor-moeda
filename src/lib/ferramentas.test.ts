import { describe, expect, it } from 'vitest';
import { ErroFerramenta, executarFerramenta, type Contexto } from './ferramentas';

const ctx: Contexto = {
  taxas: { USD: 5.5, EUR: 6.4 },
  spreads: { credito: 0.04, debito: 0.01 }
};

describe('executarFerramenta: calcular_custo_real', () => {
  it('dá o mesmo resultado da tela (tênis de US$ 120 na Flórida, crédito)', () => {
    const r = executarFerramenta(
      'calcular_custo_real',
      { preco: 120, moeda: 'USD', imposto_local_pct: 7, forma_pagamento: 'credito', preco_brasil: 850 },
      ctx
    );
    expect(r.tipo).toBe('custo_real');
    if (r.tipo !== 'custo_real') return;
    expect(r.total).toBe(760.16);
    expect(r.diferenca).toBe(89.84);
    expect(r.spread).toBe(0.04); // veio das preferências do usuário
  });

  it('usa o spread informado na pergunta em vez do configurado', () => {
    const r = executarFerramenta('calcular_custo_real', { preco: 100, moeda: 'usd', forma_pagamento: 'debito', spread_pct: 2 }, ctx);
    if (r.tipo !== 'custo_real') throw new Error();
    expect(r.spread).toBe(0.02);
    expect(r.moeda).toBe('USD');
  });

  it('usa o spread padrão quando o usuário não configurou', () => {
    const r = executarFerramenta('calcular_custo_real', { preco: 100, moeda: 'EUR', forma_pagamento: 'especie' }, ctx);
    if (r.tipo !== 'custo_real') throw new Error();
    expect(r.spread).toBe(0.03);
  });

  it.each([
    [{ preco: 10, moeda: 'XYZ', forma_pagamento: 'credito' }, /não suportada/],
    [{ preco: 10, moeda: 'JPY', forma_pagamento: 'credito' }, /Sem cotação disponível para JPY/],
    [{ preco: 10, moeda: 'GBP', forma_pagamento: 'credito' }, /Sem cotação/],
    [{ preco: -5, moeda: 'USD', forma_pagamento: 'credito' }, /positivo/],
    [{ moeda: 'USD', forma_pagamento: 'credito' }, /Falta o parâmetro preco/],
    [{ preco: 10, moeda: 'USD', forma_pagamento: 'pix' }, /inválida/],
    [{ preco: 10, moeda: 'USD', forma_pagamento: 'credito', imposto_local_pct: 70 }, /engano/]
  ])('rejeita parâmetros inválidos %#', (args, mensagem) => {
    expect(() => executarFerramenta('calcular_custo_real', args, ctx)).toThrow(ErroFerramenta);
    expect(() => executarFerramenta('calcular_custo_real', args, ctx)).toThrow(mensagem);
  });
});

describe('executarFerramenta: quanto_rende', () => {
  it('desconta spread e IOF', () => {
    const r = executarFerramenta('quanto_rende', { reais: 1000, moeda: 'USD', forma_pagamento: 'credito' }, ctx);
    if (r.tipo !== 'quanto_rende') throw new Error();
    // 1000 / 1,035 / (5,5 × 1,04) = 168,91
    expect(r.valor).toBe(168.91);
  });
});

it('rejeita ferramenta desconhecida', () => {
  expect(() => executarFerramenta('apagar_tudo', {}, ctx)).toThrow(ErroFerramenta);
});

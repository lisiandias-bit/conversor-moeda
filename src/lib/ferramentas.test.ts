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
      { preco: 120, moeda: 'USD', imposto_local_pct: 7, forma_pagamento: 'credito', preco_em_casa: 850 },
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
    [{ preco: 10, moeda: 'XYZ', forma_pagamento: 'credito' }, /Unsupported/],
    [{ preco: 10, moeda: 'JPY', forma_pagamento: 'credito' }, /No exchange rate available for JPY/],
    [{ preco: 10, moeda: 'GBP', forma_pagamento: 'credito' }, /No exchange rate/],
    [{ preco: -5, moeda: 'USD', forma_pagamento: 'credito' }, /positive/],
    [{ moeda: 'USD', forma_pagamento: 'credito' }, /Missing parameter preco/],
    [{ preco: 10, moeda: 'USD', forma_pagamento: 'pix' }, /Invalid/],
    [{ preco: 10, moeda: 'USD', forma_pagamento: 'credito', imposto_local_pct: 70 }, /mistake/]
  ])('rejeita parâmetros inválidos %#', (args, mensagem) => {
    expect(() => executarFerramenta('calcular_custo_real', args, ctx)).toThrow(ErroFerramenta);
    expect(() => executarFerramenta('calcular_custo_real', args, ctx)).toThrow(mensagem);
  });
});

describe('executarFerramenta: quanto_rende', () => {
  it('desconta spread e IOF', () => {
    const r = executarFerramenta('quanto_rende', { valor: 1000, moeda: 'USD', forma_pagamento: 'credito' }, ctx);
    if (r.tipo !== 'quanto_rende') throw new Error();
    // 1000 / 1,035 / (5,5 × 1,04) = 168,91
    expect(r.valor).toBe(168.91);
  });
});

describe('outra moeda de casa', () => {
  const australiano: Contexto = { taxas: { USD: 5.5, AUD: 3.6 }, spreads: { credito: 0.04 }, casa: 'AUD', tarifas: { credito: 0.02 } };

  it('calcula em dólar australiano, com a taxa do cartão no lugar do IOF', () => {
    const r = executarFerramenta('calcular_custo_real', { preco: 100, moeda: 'USD', forma_pagamento: 'credito' }, australiano);
    if (r.tipo !== 'custo_real') throw new Error();
    expect(r.casa).toBe('AUD');
    expect(r.tarifa).toBe(0.02);
    // 100 × (5,5 / 3,6) × 1,04 × 1,02 = 162,07
    expect(r.total).toBeCloseTo(162.07, 1);
  });

  it('a pessoa no Brasil pode calcular em reais (BRL também é moeda estrangeira para quem não é daqui)', () => {
    const r = executarFerramenta('quanto_rende', { valor: 100, moeda: 'BRL', forma_pagamento: 'credito' }, australiano);
    if (r.tipo !== 'quanto_rende') throw new Error();
    expect(r.cotacao).toBeCloseTo(1 / 3.6, 6);
  });
});

it('rejeita ferramenta desconhecida', () => {
  expect(() => executarFerramenta('apagar_tudo', {}, ctx)).toThrow(ErroFerramenta);
});

import { describe, expect, it } from 'vitest';
import { resumir, type Gasto } from './viagem';

function gasto(parcial: Partial<Gasto>): Gasto {
  return {
    id: Math.random().toString(),
    casa: 'BRL',
    data: '2026-12-17T10:00:00Z',
    descricao: null,
    preco: 10,
    moeda: 'USD',
    forma: 'credito',
    total: 60,
    base: 55,
    imposto: 0,
    taxas: 5,
    ...parcial
  };
}

describe('resumir', () => {
  it('soma total, taxas e imposto em reais, e agrupa por moeda', () => {
    const r = resumir([
      gasto({ preco: 120, moeda: 'USD', total: 710.42, taxas: 50.22, imposto: 46.2 }),
      gasto({ preco: 1200, moeda: 'JPY', total: 46.5, taxas: 3.3 }),
      gasto({ preco: 30.5, moeda: 'USD', total: 180.1, taxas: 12.7 })
    ]);
    expect(r.quantidade).toBe(3);
    expect(r.total).toBe(937.02);
    expect(r.taxas).toBe(66.22);
    expect(r.imposto).toBe(46.2);
    expect(r.porMoeda).toEqual([
      { moeda: 'JPY', preco: 1200 },
      { moeda: 'USD', preco: 150.5 }
    ]);
  });

  it('viagem vazia dá zero', () => {
    expect(resumir([])).toEqual({ quantidade: 0, total: 0, taxas: 0, imposto: 0, porMoeda: [] });
  });
});

import { describe, expect, it } from 'vitest';
import { arredondar, calcularCustoReal, quantoRende } from './custoReal';

describe('calcularCustoReal', () => {
  it('sem taxas, o total é preço × cotação', () => {
    const r = calcularCustoReal({ preco: 100, cotacao: 5, impostoLocal: 0, spread: 0, iof: 0 });
    expect(r.total).toBe(500);
    expect(r.acrescimo).toBe(0);
  });

  it('tênis de US$ 120 na Flórida (7%), crédito com 4% de spread e 3,5% de IOF', () => {
    const r = calcularCustoReal({ preco: 120, cotacao: 5.5, impostoLocal: 0.07, spread: 0.04, iof: 0.035 });
    // 120 × 1,07 = 128,40 → × 5,5 = 706,20 → × 1,04 = 734,448 → × 1,035 = 760,15368
    expect(r.precoComImposto).toBe(128.4);
    expect(r.parcelas).toEqual({ base: 660, impostoLocal: 46.2, spread: 28.25, iof: 25.71 });
    expect(r.total).toBe(760.16);
    expect(r.total).toBe(arredondar(r.parcelas.base + r.parcelas.impostoLocal + r.parcelas.spread + r.parcelas.iof));
  });

  it('o acréscimo reflete todas as taxas compostas', () => {
    const r = calcularCustoReal({ preco: 1000, cotacao: 1, impostoLocal: 0.1, spread: 0.1, iof: 0.1 });
    expect(r.total).toBe(1331);
    expect(r.acrescimo).toBeCloseTo(0.331, 6);
  });

  it('preço zero dá total zero', () => {
    const r = calcularCustoReal({ preco: 0, cotacao: 5, impostoLocal: 0.07, spread: 0.04, iof: 0.035 });
    expect(r.total).toBe(0);
    expect(r.acrescimo).toBe(0);
  });

  it('rejeita valores negativos, NaN e cotação zero', () => {
    const ok = { preco: 10, cotacao: 5, impostoLocal: 0, spread: 0, iof: 0 };
    expect(() => calcularCustoReal({ ...ok, preco: -1 })).toThrow(RangeError);
    expect(() => calcularCustoReal({ ...ok, spread: NaN })).toThrow(RangeError);
    expect(() => calcularCustoReal({ ...ok, cotacao: 0 })).toThrow(RangeError);
  });
});

describe('quantoRende', () => {
  it('é o inverso do custo real sem imposto local', () => {
    const rende = quantoRende(1000, 5, 0.04, 0.035);
    const volta = calcularCustoReal({ preco: rende, cotacao: 5, impostoLocal: 0, spread: 0.04, iof: 0.035 });
    expect(volta.total).toBeCloseTo(1000, 0);
  });

  it('sem taxas, R$ 1.000 a R$ 5 rende 200', () => {
    expect(quantoRende(1000, 5, 0, 0)).toBe(200);
  });
});

describe('arredondar', () => {
  it('corrige o caso clássico de ponto flutuante', () => {
    expect(arredondar(1.005)).toBe(1.01);
  });
});

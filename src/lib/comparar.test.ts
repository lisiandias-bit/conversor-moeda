import { describe, expect, it } from 'vitest';
import { compararFormas } from './comparar';

const SPREADS = { credito: 0.04, debito: 0.01, especie: 0.03 };
const IOF = { credito: 0.035, debito: 0.035, especie: 0.035 };

describe('compararFormas', () => {
  it('ordena da mais barata para a mais cara e mostra a diferença', () => {
    const opcoes = compararFormas(120, 5.5, 0.07, SPREADS, IOF);
    expect(opcoes.map((o) => o.forma)).toEqual(['debito', 'especie', 'credito']);
    expect(opcoes[0].aMais).toBe(0);
    // 120 × 1,07 × 5,5 = 706,20 · com spread e IOF de 3,5%
    expect(opcoes[0].total).toBeCloseTo(706.2 * 1.01 * 1.035, 1);
    expect(opcoes[2].aMais).toBeCloseTo(opcoes[2].total - opcoes[0].total, 2);
  });

  it('respeita o spread que a pessoa configurou', () => {
    const opcoes = compararFormas(100, 5, 0, { credito: 0, debito: 0.05, especie: 0.05 }, IOF);
    expect(opcoes[0].forma).toBe('credito');
  });

  it('em empate, a diferença é zero e a ordem segue a tabela', () => {
    const opcoes = compararFormas(100, 5, 0, { credito: 0.02, debito: 0.02, especie: 0.02 }, IOF);
    expect(opcoes.map((o) => o.aMais)).toEqual([0, 0, 0]);
    expect(opcoes.map((o) => o.forma)).toEqual(['credito', 'debito', 'especie']);
  });

  it('fora do Brasil, a taxa do cartão pesa na comparação', () => {
    const opcoes = compararFormas(100, 1, 0, { credito: 0, debito: 0, especie: 0.02 }, { credito: 0.03, debito: 0, especie: 0 });
    expect(opcoes.map((o) => o.forma)).toEqual(['debito', 'especie', 'credito']);
  });
});

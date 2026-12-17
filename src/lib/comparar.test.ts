import { describe, expect, it } from 'vitest';
import { compararFormas } from './comparar';

const SPREADS = { credito: 0.04, debito: 0.01, especie: 0.03 };

describe('compararFormas', () => {
  it('ordena da mais barata para a mais cara e mostra a diferença', () => {
    const opcoes = compararFormas(120, 5.5, 0.07, SPREADS);
    expect(opcoes.map((o) => o.forma)).toEqual(['debito', 'especie', 'credito']);
    expect(opcoes[0].aMais).toBe(0);
    // 120 × 1,07 × 5,5 = 706,20 · com spread e IOF de 3,5%
    expect(opcoes[0].total).toBeCloseTo(706.2 * 1.01 * 1.035, 1);
    expect(opcoes[2].aMais).toBeCloseTo(opcoes[2].total - opcoes[0].total, 2);
  });

  it('respeita o spread que a pessoa configurou', () => {
    const opcoes = compararFormas(100, 5, 0, { credito: 0, debito: 0.05, especie: 0.05 });
    expect(opcoes[0].forma).toBe('credito');
  });

  it('em empate, a diferença é zero e a ordem segue a tabela', () => {
    const opcoes = compararFormas(100, 5, 0, { credito: 0.02, debito: 0.02, especie: 0.02 });
    expect(opcoes.map((o) => o.aMais)).toEqual([0, 0, 0]);
    expect(opcoes.map((o) => o.forma)).toEqual(['credito', 'debito', 'especie']);
  });
});

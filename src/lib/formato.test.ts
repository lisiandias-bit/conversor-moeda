import { describe, expect, it } from 'vitest';
import { lerNumero } from './formato';

describe('lerNumero', () => {
  it.each([
    ['1250,50', 1250.5],
    ['1.250,50', 1250.5],
    ['1250.50', 1250.5],
    ['120', 120],
    [' 0,99 ', 0.99],
    ['1.250', 1250],
    ['19.99', 19.99]
  ])('lê %s', (texto, esperado) => {
    expect(lerNumero(texto)).toBe(esperado);
  });

  it.each(['', 'abc', '-5', '1,2,3', 'R$ 10'])('rejeita %s', (texto) => {
    expect(lerNumero(texto)).toBeNaN();
  });
});

import { describe, expect, it } from 'vitest';
import { lerNumero } from './formato';

describe('lerNumero em português', () => {
  it.each([
    ['1250,50', 1250.5],
    ['1.250,50', 1250.5],
    ['1250.50', 1250.5],
    ['120', 120],
    [' 0,99 ', 0.99],
    ['1.250', 1250],
    ['19.99', 19.99],
    ['1,250.50', 1250.5]
  ])('lê %s', (texto, esperado) => {
    expect(lerNumero(texto, ',')).toBe(esperado);
  });

  it.each(['', 'abc', '-5', '1,2,3', 'R$ 10'])('rejeita %s', (texto) => {
    expect(lerNumero(texto, ',')).toBeNaN();
  });
});

describe('lerNumero em inglês', () => {
  it.each([
    ['1,250.50', 1250.5],
    ['1,250', 1250],
    ['12,5', 12.5],
    ['19.99', 19.99],
    ['1.250', 1.25],
    ['1,00,000', 100000],
    ['100000', 100000]
  ])('lê %s', (texto, esperado) => {
    expect(lerNumero(texto, '.')).toBe(esperado);
  });
});

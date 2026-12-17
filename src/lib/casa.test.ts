import { describe, expect, it } from 'vitest';
import { cotacaoEm, idiomaInicial, localeDe, moedaCasaInicial, tarifaDe } from './casa';

const TAXAS = { USD: 5.5, EUR: 6.4, INR: 0.064 };

describe('cotacaoEm', () => {
  it('em reais, usa a cotação como veio', () => {
    expect(cotacaoEm(TAXAS, 'USD', 'BRL')).toBe(5.5);
  });
  it('cruza para outra moeda de casa', () => {
    expect(cotacaoEm(TAXAS, 'USD', 'INR')).toBeCloseTo(85.9375, 4);
    expect(cotacaoEm(TAXAS, 'BRL', 'USD')).toBeCloseTo(1 / 5.5, 6);
    expect(cotacaoEm(TAXAS, 'EUR', 'USD')).toBeCloseTo(6.4 / 5.5, 6);
  });
  it('sem cotação, devolve undefined', () => {
    expect(cotacaoEm(TAXAS, 'JPY', 'BRL')).toBeUndefined();
    expect(cotacaoEm(TAXAS, 'USD', 'JPY')).toBeUndefined();
  });
});

describe('tarifaDe', () => {
  it('no Brasil é o IOF, mesmo que a pessoa tenha mexido na taxa', () => {
    expect(tarifaDe('BRL', 'credito', { credito: 0.01 })).toBe(0.035);
  });
  it('fora do Brasil é a taxa do banco, com padrão de 3% no cartão', () => {
    expect(tarifaDe('AUD', 'credito')).toBe(0.03);
    expect(tarifaDe('AUD', 'especie')).toBe(0);
    expect(tarifaDe('INR', 'debito', { debito: 0 })).toBe(0);
    expect(tarifaDe('INR', 'debito', { debito: 5 })).toBe(0.03); // valor absurdo volta ao padrão
  });
});

describe('primeiro acesso', () => {
  it('adivinha a moeda pelo país do aparelho', () => {
    expect(moedaCasaInicial(['en-IN', 'en'])).toBe('INR');
    expect(moedaCasaInicial(['zh-CN'])).toBe('CNY');
    expect(moedaCasaInicial(['en-AU'])).toBe('AUD');
    expect(moedaCasaInicial(['pt-BR'])).toBe('BRL');
    expect(moedaCasaInicial(['pt'])).toBe('BRL');
    expect(moedaCasaInicial(['en'])).toBe('USD');
  });
  it('português para quem usa português; inglês para o resto', () => {
    expect(idiomaInicial(['pt-PT'])).toBe('pt');
    expect(idiomaInicial(['zh-CN', 'en'])).toBe('en');
  });
  it('formata números como no aparelho', () => {
    expect(localeDe('en', ['en-IN'])).toBe('en-IN');
    expect(localeDe('en', ['zh-CN'])).toBe('en-US');
    expect(localeDe('pt', ['en-US'])).toBe('pt-BR');
  });
});

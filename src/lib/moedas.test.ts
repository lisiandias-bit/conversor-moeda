import { describe, expect, it } from 'vitest';
import { buscarMoedas, CODIGOS_CONHECIDOS, nomeMoeda, normalizar, paises } from './moedas';

const TODAS = CODIGOS_CONHECIDOS;

describe('catálogo de moedas', () => {
  it('cobre as principais moedas do mundo, sem o real', () => {
    expect(TODAS.length).toBeGreaterThan(150);
    expect(TODAS).not.toContain('BRL');
    for (const c of ['USD', 'EUR', 'JPY', 'CLP', 'MXN', 'XOF', 'ZAR']) expect(TODAS).toContain(c);
  });

  it('dá nomes em português', () => {
    expect(nomeMoeda('USD')).toBe('Dólar americano');
    expect(nomeMoeda('JPY')).toMatch(/^Iene/);
    expect(paises('EUR')).toContain('Portugal');
  });

  it('normaliza acentos e caixa', () => {
    expect(normalizar('  Japão ')).toBe('japao');
  });
});

describe('busca de moedas', () => {
  it('acha pelo código exato primeiro', () => {
    expect(buscarMoedas('clp', TODAS)[0]).toBe('CLP');
  });

  it('acha pelo país, sem acento', () => {
    expect(buscarMoedas('japao', TODAS)[0]).toBe('JPY');
    expect(buscarMoedas('portugal', TODAS)[0]).toBe('EUR');
    expect(buscarMoedas('equador', TODAS)).toContain('USD');
  });

  it('acha pelo nome da moeda, com as mais usadas primeiro', () => {
    const dolares = buscarMoedas('dolar', TODAS);
    expect(dolares[0]).toBe('USD');
    expect(dolares).toContain('CAD');
    expect(dolares).toContain('AUD');
    expect(buscarMoedas('peso', TODAS).slice(0, 3)).toEqual(['ARS', 'CLP', 'UYU']);
  });

  it('devolve vazio quando nada combina', () => {
    expect(buscarMoedas('zzzz', TODAS)).toEqual([]);
  });
});

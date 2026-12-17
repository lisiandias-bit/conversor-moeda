import { describe, expect, it } from 'vitest';
import { buscarMoedas, CODIGOS_CONHECIDOS, definirIdiomaMoedas, moedaDoPais, nomeMoeda, normalizar, paises } from './moedas';

const TODAS = CODIGOS_CONHECIDOS;

describe('catálogo de moedas', () => {
  it('cobre as principais moedas do mundo, inclusive o real', () => {
    expect(TODAS.length).toBeGreaterThan(150);
    for (const c of ['BRL', 'USD', 'EUR', 'JPY', 'CLP', 'MXN', 'XOF', 'ZAR', 'INR', 'CNY', 'AUD']) expect(TODAS).toContain(c);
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
    expect(buscarMoedas('peso', TODAS).slice(0, 2)).toEqual(['MXN', 'ARS']);
  });

  it('devolve vazio quando nada combina', () => {
    expect(buscarMoedas('zzzz', TODAS)).toEqual([]);
  });
});

describe('moeda de casa e idioma', () => {
  it('acha a moeda pelo país do aparelho', () => {
    expect(moedaDoPais('IN')).toBe('INR');
    expect(moedaDoPais('au')).toBe('AUD');
    expect(moedaDoPais('PT')).toBe('EUR');
    expect(moedaDoPais('BR')).toBe('BRL');
    expect(moedaDoPais('ZZ')).toBeUndefined();
  });

  it('troca o idioma dos nomes e da busca', () => {
    definirIdiomaMoedas('en-US');
    expect(nomeMoeda('JPY')).toBe('Japanese Yen');
    expect(buscarMoedas('japan', ['USD', 'JPY'])).toEqual(['JPY']);
    definirIdiomaMoedas('pt-BR');
    expect(nomeMoeda('USD')).toBe('Dólar americano');
  });
});

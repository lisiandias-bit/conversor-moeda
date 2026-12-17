// Moeda de casa: a moeda em que a pessoa vê todos os resultados (real, rúpia, dólar
// australiano…). As cotações chegam do servidor em reais por unidade; daqui sai a
// cotação cruzada para qualquer moeda de casa.

import { FORMAS_PAGAMENTO, type FormaPagamento } from './config';
import { moedaDoPais } from './moedas';

export type Idioma = 'pt' | 'en';
export type Tarifas = Record<FormaPagamento, number>;

/**
 * Taxa de compra no exterior cobrada pelo banco, quando a moeda de casa não é o real.
 * Começa em 3% nos cartões (o comum no mundo) e 0% no dinheiro; a pessoa ajusta.
 */
export const TARIFAS_PADRAO: Tarifas = { credito: 0.03, debito: 0.03, especie: 0 };

/** No Brasil a tarifa é o IOF, fixado em lei; fora dele, a taxa do cartão é do banco. */
export function usaIof(casa: string): boolean {
  return casa === 'BRL';
}

/** Tarifa sobre o valor já convertido: IOF no Brasil, taxa do banco nos outros países. */
export function tarifaDe(casa: string, forma: FormaPagamento, tarifas?: Partial<Tarifas>): number {
  if (usaIof(casa)) return FORMAS_PAGAMENTO[forma].iof;
  const t = tarifas?.[forma];
  return typeof t === 'number' && t >= 0 && t <= 0.1 ? t : TARIFAS_PADRAO[forma];
}

/** Quanto 1 unidade de `codigo` vale na moeda de casa. `taxas` vem em reais por unidade. */
export function cotacaoEm(taxas: Record<string, number>, codigo: string, casa: string): number | undefined {
  const emReais = (c: string) => (c === 'BRL' ? 1 : taxas[c]);
  const de = emReais(codigo);
  const para = emReais(casa);
  if (!de || !para || !Number.isFinite(de) || !Number.isFinite(para)) return undefined;
  return de / para;
}

/** Locale de formatação de números para o idioma escolhido. */
export function localeDe(idioma: Idioma, preferidos: readonly string[] = navegadorIdiomas()): string {
  if (idioma === 'pt') return preferidos.find((l) => /^pt-PT/i.test(l)) ? 'pt-PT' : 'pt-BR';
  return preferidos.find((l) => /^en(-|$)/i.test(l)) ?? 'en-US';
}

/** Primeiro acesso: idioma do aparelho (português ou, para todo o resto, inglês). */
export function idiomaInicial(preferidos: readonly string[] = navegadorIdiomas()): Idioma {
  return /^pt/i.test(preferidos[0] ?? '') ? 'pt' : 'en';
}

/** Primeiro acesso: moeda do país do aparelho ("en-IN" → INR, "pt-BR" → BRL). */
export function moedaCasaInicial(preferidos: readonly string[] = navegadorIdiomas()): string {
  for (const l of preferidos) {
    const pais = l.split('-')[1];
    const moeda = pais && moedaDoPais(pais);
    if (moeda) return moeda;
  }
  const lingua = (preferidos[0] ?? '').toLowerCase();
  // Sem país no idioma ("pt", "en"): o palpite mais provável.
  if (lingua.startsWith('pt')) return 'BRL';
  if (lingua.startsWith('ja')) return 'JPY';
  if (lingua.startsWith('zh')) return 'CNY';
  return 'USD';
}

function navegadorIdiomas(): readonly string[] {
  if (typeof navigator === 'undefined') return ['pt-BR'];
  return navigator.languages?.length ? navigator.languages : [navigator.language];
}

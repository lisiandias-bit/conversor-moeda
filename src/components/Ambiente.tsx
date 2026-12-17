import { createContext, useContext } from 'react';
import { cotacaoEm, tarifaDe, usaIof, type Idioma, type Tarifas } from '../lib/casa';
import type { FormaPagamento } from '../lib/config';
import { tradutor, type Tradutor } from '../lib/i18n';

/** O que toda tela precisa saber: idioma, moeda de casa e cotações. */
export interface Ambiente {
  idioma: Idioma;
  t: Tradutor;
  /** Moeda em que os resultados aparecem. */
  casa: string;
  /** Quanto 1 unidade de `codigo` vale na moeda de casa. */
  cotar: (codigo: string) => number | undefined;
  /** IOF (casa BRL) ou taxa do cartão no exterior, por forma de pagamento. */
  tarifa: (forma: FormaPagamento) => number;
  /** "IOF" ou "taxa do cartão no exterior", no idioma da tela. */
  nomeTarifa: string;
}

export function criarAmbiente(idioma: Idioma, casa: string, taxas: Record<string, number>, tarifas: Tarifas): Ambiente {
  const t = tradutor(idioma);
  return {
    idioma,
    t,
    casa,
    cotar: (codigo) => cotacaoEm(taxas, codigo, casa),
    tarifa: (forma) => tarifaDe(casa, forma, tarifas),
    nomeTarifa: usaIof(casa) ? t('tarifa.iof') : t('tarifa.exterior')
  };
}

const Contexto = createContext<Ambiente>(criarAmbiente('pt', 'BRL', {}, { credito: 0, debito: 0, especie: 0 }));

export const ProvedorAmbiente = Contexto.Provider;

export function useAmbiente(): Ambiente {
  return useContext(Contexto);
}

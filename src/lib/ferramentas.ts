// Ferramentas que o assistente de IA pode chamar.
//
// A IA NUNCA faz contas: ela só entende a pergunta e escolhe os parâmetros.
// Quem calcula é o mesmo motor da tela (custoReal.ts), com as mesmas cotações
// que o usuário está vendo. Assim os números do chat batem com os do app.

import { FORMAS_PAGAMENTO, type CodigoMoeda, type FormaPagamento } from './config';
import { moedaConhecida } from './moedas';
import { arredondar, calcularCustoReal, quantoRende } from './custoReal';

export type Taxas = Record<CodigoMoeda, number>;
export type Spreads = Partial<Record<FormaPagamento, number>>;

/** Contexto que vem do app: cotações e spreads configurados pelo usuário. */
export interface Contexto {
  taxas: Taxas;
  spreads: Spreads;
}

const FORMAS = Object.keys(FORMAS_PAGAMENTO) as FormaPagamento[];

// Definições no formato de "tools" da API da OpenAI (Chat Completions).
export const DEFINICOES_FERRAMENTAS = [
  {
    type: 'function',
    function: {
      name: 'calcular_custo_real',
      description:
        'Calcula quanto uma compra no exterior custa de verdade em reais, com imposto local, spread do banco e IOF. ' +
        'Opcionalmente compara com um preço no Brasil.',
      parameters: {
        type: 'object',
        properties: {
          preco: { type: 'number', description: 'Preço na etiqueta, na moeda estrangeira.' },
          moeda: { type: 'string', description: 'Código ISO 4217 da moeda do preço, em maiúsculas. Ex.: USD, EUR, JPY, CLP.' },
          imposto_local_pct: {
            type: 'number',
            description: 'Imposto local NÃO incluso na etiqueta, em %. Ex.: 7 para a Flórida. Use 0 se não houver ou se já estiver incluso (VAT europeu).'
          },
          forma_pagamento: { type: 'string', enum: FORMAS, description: 'credito, debito (conta global) ou especie.' },
          spread_pct: { type: 'number', description: 'Spread do banco em %. Omita para usar o que o usuário configurou no app.' },
          preco_brasil: { type: 'number', description: 'Preço do mesmo produto no Brasil, em reais, se o usuário quiser comparar.' }
        },
        required: ['preco', 'moeda', 'forma_pagamento'],
        additionalProperties: false
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'quanto_rende',
      description: 'Calcula quanto um valor em reais rende numa moeda estrangeira, já descontando spread e IOF.',
      parameters: {
        type: 'object',
        properties: {
          reais: { type: 'number', description: 'Valor em reais.' },
          moeda: { type: 'string', description: 'Código ISO 4217 da moeda, em maiúsculas. Ex.: USD, EUR, JPY.' },
          forma_pagamento: { type: 'string', enum: FORMAS },
          spread_pct: { type: 'number', description: 'Spread em %. Omita para usar o configurado no app.' }
        },
        required: ['reais', 'moeda', 'forma_pagamento'],
        additionalProperties: false
      }
    }
  }
] as const;

/** Resultado de uma ferramenta, também exibido como cartão no chat. */
export type Calculo =
  | {
      tipo: 'custo_real';
      moeda: CodigoMoeda;
      preco: number;
      forma: FormaPagamento;
      cotacao: number;
      impostoLocal: number;
      spread: number;
      iof: number;
      parcelas: { base: number; impostoLocal: number; spread: number; iof: number };
      total: number;
      acrescimo: number;
      precoBrasil?: number;
      diferenca?: number;
    }
  | {
      tipo: 'quanto_rende';
      moeda: CodigoMoeda;
      reais: number;
      forma: FormaPagamento;
      cotacao: number;
      spread: number;
      iof: number;
      valor: number;
    };

export class ErroFerramenta extends Error {}

function numero(valor: unknown, nome: string, { opcional = false } = {}): number | undefined {
  if (valor === undefined || valor === null) {
    if (opcional) return undefined;
    throw new ErroFerramenta(`Falta o parâmetro ${nome}.`);
  }
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0) throw new ErroFerramenta(`${nome} precisa ser um número positivo.`);
  return n;
}

function moedaValida(valor: unknown, ctx: Contexto): { moeda: CodigoMoeda; cotacao: number } {
  const moeda = String(valor ?? '').trim().toUpperCase();
  if (!moedaConhecida(moeda)) {
    throw new ErroFerramenta(`Moeda não suportada: ${valor}. Use um código ISO 4217, como USD, EUR ou JPY.`);
  }
  const cotacao = ctx.taxas[moeda];
  if (!cotacao || !Number.isFinite(cotacao) || cotacao <= 0) {
    throw new ErroFerramenta(`Sem cotação disponível para ${moeda} no momento.`);
  }
  return { moeda, cotacao };
}

function formaValida(valor: unknown): FormaPagamento {
  const forma = String(valor ?? '') as FormaPagamento;
  if (!(forma in FORMAS_PAGAMENTO)) throw new ErroFerramenta(`Forma de pagamento inválida: ${valor}.`);
  return forma;
}

function spreadDe(pct: number | undefined, forma: FormaPagamento, ctx: Contexto): number {
  if (pct !== undefined) {
    if (pct > 20) throw new ErroFerramenta('Spread acima de 20% parece um engano.');
    return pct / 100;
  }
  return ctx.spreads[forma] ?? FORMAS_PAGAMENTO[forma].spreadPadrao;
}

/** Executa uma ferramenta pedida pela IA. Lança ErroFerramenta se os parâmetros forem inválidos. */
export function executarFerramenta(nome: string, args: Record<string, unknown>, ctx: Contexto): Calculo {
  if (nome === 'calcular_custo_real') {
    const preco = numero(args.preco, 'preco')!;
    const { moeda, cotacao } = moedaValida(args.moeda, ctx);
    const forma = formaValida(args.forma_pagamento);
    const impostoPct = numero(args.imposto_local_pct, 'imposto_local_pct', { opcional: true }) ?? 0;
    if (impostoPct > 30) throw new ErroFerramenta('Imposto local acima de 30% parece um engano.');
    const spread = spreadDe(numero(args.spread_pct, 'spread_pct', { opcional: true }), forma, ctx);
    const iof = FORMAS_PAGAMENTO[forma].iof;
    const precoBrasil = numero(args.preco_brasil, 'preco_brasil', { opcional: true });

    const r = calcularCustoReal({ preco, cotacao, impostoLocal: impostoPct / 100, spread, iof });
    return {
      tipo: 'custo_real',
      moeda,
      preco,
      forma,
      cotacao,
      impostoLocal: impostoPct / 100,
      spread,
      iof,
      parcelas: r.parcelas,
      total: r.total,
      acrescimo: r.acrescimo,
      ...(precoBrasil !== undefined && precoBrasil > 0
        ? { precoBrasil, diferenca: arredondar(precoBrasil - r.total) }
        : {})
    };
  }

  if (nome === 'quanto_rende') {
    const reais = numero(args.reais, 'reais')!;
    const { moeda, cotacao } = moedaValida(args.moeda, ctx);
    const forma = formaValida(args.forma_pagamento);
    const spread = spreadDe(numero(args.spread_pct, 'spread_pct', { opcional: true }), forma, ctx);
    const iof = FORMAS_PAGAMENTO[forma].iof;
    return { tipo: 'quanto_rende', moeda, reais, forma, cotacao, spread, iof, valor: quantoRende(reais, cotacao, spread, iof) };
  }

  throw new ErroFerramenta(`Ferramenta desconhecida: ${nome}.`);
}

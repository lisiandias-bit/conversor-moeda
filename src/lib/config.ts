// Tabela de taxas usadas no cálculo de "custo real".
//
// IMPORTANTE: as alíquotas de IOF mudam por decreto. Os valores abaixo seguem o
// Decreto 12.499/2025 (vigente na data desta versão). Ao mudar a lei, atualize
// SÓ este arquivo — o motor de cálculo lê tudo daqui.

export type { CodigoMoeda } from './moedas';

export type FormaPagamento = 'credito' | 'debito' | 'especie';

export interface PerfilPagamento {
  nome: string;
  descricao: string;
  /** IOF em fração (0.035 = 3,5%). */
  iof: number;
  /** Spread sugerido em fração; o usuário pode ajustar. */
  spreadPadrao: number;
}

export const FORMAS_PAGAMENTO: Record<FormaPagamento, PerfilPagamento> = {
  credito: {
    nome: 'Cartão de crédito',
    descricao: 'Cartão brasileiro usado no exterior',
    iof: 0.035,
    spreadPadrao: 0.04
  },
  debito: {
    nome: 'Débito / conta global',
    descricao: 'Wise, Nomad, C6 Global e similares',
    iof: 0.035,
    spreadPadrao: 0.01
  },
  especie: {
    nome: 'Dinheiro em espécie',
    descricao: 'Compra de papel-moeda em casa de câmbio',
    iof: 0.035,
    spreadPadrao: 0.03
  }
};

export interface PresetImposto {
  rotulo: string;
  taxa: number;
  nota?: string;
}

// Impostos sobre consumo que NÃO vêm na etiqueta. Dependem do país da moeda:
// nos EUA e no Canadá o imposto entra no caixa; na maior parte do mundo (IVA/VAT)
// ele já vem no preço.
const SEM_IMPOSTO: PresetImposto = {
  rotulo: 'Já incluso no preço',
  taxa: 0,
  nota: 'Na maioria dos países o imposto (IVA/VAT) já vem na etiqueta.'
};

const PRESETS_POR_MOEDA: Record<string, PresetImposto[]> = {
  USD: [
    { rotulo: 'Sem imposto', taxa: 0, nota: 'Alguns estados, como Oregon e Delaware, não cobram sales tax.' },
    { rotulo: 'Flórida 7%', taxa: 0.07, nota: 'O sales tax varia por estado e cidade (0% a ~10%) e é somado no caixa.' },
    { rotulo: 'Texas 8,25%', taxa: 0.0825, nota: 'O sales tax varia por estado e cidade (0% a ~10%) e é somado no caixa.' },
    { rotulo: 'Nova York 8,875%', taxa: 0.08875, nota: 'O sales tax varia por estado e cidade (0% a ~10%) e é somado no caixa.' }
  ],
  CAD: [
    { rotulo: 'Alberta 5%', taxa: 0.05, nota: 'No Canadá o imposto (GST/HST/PST) é somado no caixa.' },
    { rotulo: 'Col. Britânica 12%', taxa: 0.12, nota: 'No Canadá o imposto (GST/HST/PST) é somado no caixa.' },
    { rotulo: 'Ontário 13%', taxa: 0.13, nota: 'No Canadá o imposto (GST/HST/PST) é somado no caixa.' },
    { rotulo: 'Quebec 14,975%', taxa: 0.14975, nota: 'No Canadá o imposto (GST/HST/PST) é somado no caixa.' }
  ]
};

export function presetsImposto(moeda: string): PresetImposto[] {
  return PRESETS_POR_MOEDA[moeda] ?? [SEM_IMPOSTO];
}

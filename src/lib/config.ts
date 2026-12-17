// Tabela de taxas usadas no cálculo de "custo real".
//
// IMPORTANTE: as alíquotas de IOF mudam por decreto. Os valores abaixo seguem o
// Decreto 12.499/2025 (vigente na data desta versão). Ao mudar a lei, atualize
// SÓ este arquivo — o motor de cálculo lê tudo daqui. O IOF só vale para quem tem
// o real como moeda de casa; os outros usam a taxa do cartão (casa.ts).
// Os nomes das formas de pagamento ficam nas traduções (i18n.ts).

export type { CodigoMoeda } from './moedas';

export type FormaPagamento = 'credito' | 'debito' | 'especie';

export interface PerfilPagamento {
  /** IOF em fração (0.035 = 3,5%), para quem tem o real como moeda de casa. */
  iof: number;
  /** Spread sugerido em fração; o usuário pode ajustar. */
  spreadPadrao: number;
}

export const FORMAS_PAGAMENTO: Record<FormaPagamento, PerfilPagamento> = {
  credito: { iof: 0.035, spreadPadrao: 0.04 },
  debito: { iof: 0.035, spreadPadrao: 0.01 },
  especie: { iof: 0.035, spreadPadrao: 0.03 }
};

type Texto = { pt: string; en: string };

export interface PresetImposto {
  rotulo: string;
  taxa: number;
  nota?: string;
}

interface PresetBruto {
  rotulo: Texto;
  taxa: number;
  nota?: Texto;
}

// Impostos sobre consumo que NÃO vêm na etiqueta. Dependem do país da moeda:
// nos EUA e no Canadá o imposto entra no caixa; na maior parte do mundo (IVA/VAT)
// ele já vem no preço.
const SEM_IMPOSTO: PresetBruto = {
  rotulo: { pt: 'Já incluso no preço', en: 'Included in the price' },
  taxa: 0,
  nota: {
    pt: 'Na maioria dos países o imposto (IVA/VAT) já vem na etiqueta.',
    en: 'In most countries the tax (VAT/GST) is already in the tag price.'
  }
};

const NOTA_EUA: Texto = {
  pt: 'O sales tax varia por estado e cidade (0% a ~10%) e é somado no caixa.',
  en: 'Sales tax varies by state and city (0% to ~10%) and is added at the register.'
};
const NOTA_CANADA: Texto = {
  pt: 'No Canadá o imposto (GST/HST/PST) é somado no caixa.',
  en: 'In Canada the tax (GST/HST/PST) is added at the register.'
};

const PRESETS_POR_MOEDA: Record<string, PresetBruto[]> = {
  USD: [
    {
      rotulo: { pt: 'Sem imposto', en: 'No tax' },
      taxa: 0,
      nota: { pt: 'Alguns estados, como Oregon e Delaware, não cobram sales tax.', en: 'Some states, like Oregon and Delaware, have no sales tax.' }
    },
    { rotulo: { pt: 'Flórida 7%', en: 'Florida 7%' }, taxa: 0.07, nota: NOTA_EUA },
    { rotulo: { pt: 'Texas 8,25%', en: 'Texas 8.25%' }, taxa: 0.0825, nota: NOTA_EUA },
    { rotulo: { pt: 'Nova York 8,875%', en: 'New York 8.875%' }, taxa: 0.08875, nota: NOTA_EUA }
  ],
  CAD: [
    { rotulo: { pt: 'Alberta 5%', en: 'Alberta 5%' }, taxa: 0.05, nota: NOTA_CANADA },
    { rotulo: { pt: 'Col. Britânica 12%', en: 'British Columbia 12%' }, taxa: 0.12, nota: NOTA_CANADA },
    { rotulo: { pt: 'Ontário 13%', en: 'Ontario 13%' }, taxa: 0.13, nota: NOTA_CANADA },
    { rotulo: { pt: 'Quebec 14,975%', en: 'Quebec 14.975%' }, taxa: 0.14975, nota: NOTA_CANADA }
  ]
};

export function presetsImposto(moeda: string, idioma: 'pt' | 'en' = 'pt'): PresetImposto[] {
  return (PRESETS_POR_MOEDA[moeda] ?? [SEM_IMPOSTO]).map((p) => ({
    rotulo: p.rotulo[idioma],
    taxa: p.taxa,
    nota: p.nota?.[idioma]
  }));
}

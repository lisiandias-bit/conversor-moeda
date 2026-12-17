// Tabela de taxas usadas no cálculo de "custo real".
//
// IMPORTANTE: as alíquotas de IOF mudam por decreto. Os valores abaixo seguem o
// Decreto 12.499/2025 (vigente na data desta versão). Ao mudar a lei, atualize
// SÓ este arquivo — o motor de cálculo lê tudo daqui.

export type CodigoMoeda = 'USD' | 'EUR' | 'GBP' | 'ARS' | 'CAD';

export const MOEDAS: Record<CodigoMoeda, { nome: string; bandeira: string }> = {
  USD: { nome: 'Dólar americano', bandeira: '🇺🇸' },
  EUR: { nome: 'Euro', bandeira: '🇪🇺' },
  GBP: { nome: 'Libra esterlina', bandeira: '🇬🇧' },
  ARS: { nome: 'Peso argentino', bandeira: '🇦🇷' },
  CAD: { nome: 'Dólar canadense', bandeira: '🇨🇦' }
};

export const CODIGOS = Object.keys(MOEDAS) as CodigoMoeda[];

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

// Impostos sobre consumo que NÃO vêm na etiqueta (ou vêm, no caso do VAT).
export const PRESETS_IMPOSTO: PresetImposto[] = [
  { rotulo: 'Nenhum', taxa: 0, nota: 'Na Europa e no Reino Unido o VAT já vem no preço.' },
  { rotulo: 'EUA · média 7%', taxa: 0.07, nota: 'O Sales Tax varia por estado e cidade (0% a ~10%).' },
  { rotulo: 'Flórida 7%', taxa: 0.07 },
  { rotulo: 'Nova York 8,875%', taxa: 0.08875 },
  { rotulo: 'Canadá (ON) 13%', taxa: 0.13 }
];

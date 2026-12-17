// Catálogo de moedas: código ISO 4217 → país da bandeira e países onde é usada.
//
// Nomes de moedas e países vêm do próprio navegador/Node (Intl.DisplayNames, no idioma
// do app), então não há tradução para manter aqui. O app só mostra as moedas para as
// quais a API de câmbio devolveu cotação.

export type CodigoMoeda = string;

interface Entrada {
  /** País (ISO 3166) usado na bandeira. */
  pais: string;
  /** Outros países onde a moeda circula, para a busca ("portugal" encontra EUR). */
  outros?: string[];
}

const CATALOGO: Record<string, Entrada> = {
  AED: { pais: 'AE' }, AFN: { pais: 'AF' }, ALL: { pais: 'AL' }, AMD: { pais: 'AM' },
  ANG: { pais: 'CW', outros: ['SX'] }, AOA: { pais: 'AO' }, ARS: { pais: 'AR' },
  AUD: { pais: 'AU', outros: ['KI', 'NR', 'TV'] }, AWG: { pais: 'AW' }, AZN: { pais: 'AZ' },
  BAM: { pais: 'BA' }, BBD: { pais: 'BB' }, BDT: { pais: 'BD' }, BGN: { pais: 'BG' },
  BHD: { pais: 'BH' }, BIF: { pais: 'BI' }, BMD: { pais: 'BM' }, BND: { pais: 'BN' },
  BOB: { pais: 'BO' }, BRL: { pais: 'BR' }, BSD: { pais: 'BS' }, BTN: { pais: 'BT' }, BWP: { pais: 'BW' },
  BYN: { pais: 'BY' }, BZD: { pais: 'BZ' }, CAD: { pais: 'CA' }, CDF: { pais: 'CD' },
  CHF: { pais: 'CH', outros: ['LI'] }, CLP: { pais: 'CL' }, CNY: { pais: 'CN' },
  COP: { pais: 'CO' }, CRC: { pais: 'CR' }, CUP: { pais: 'CU' }, CVE: { pais: 'CV' },
  CZK: { pais: 'CZ' }, DJF: { pais: 'DJ' }, DKK: { pais: 'DK', outros: ['GL', 'FO'] },
  DOP: { pais: 'DO' }, DZD: { pais: 'DZ' }, EGP: { pais: 'EG' }, ERN: { pais: 'ER' },
  ETB: { pais: 'ET' },
  EUR: {
    pais: 'EU',
    outros: ['PT', 'ES', 'FR', 'IT', 'DE', 'NL', 'BE', 'IE', 'AT', 'GR', 'FI', 'LU', 'MT', 'CY',
      'SK', 'SI', 'EE', 'LV', 'LT', 'HR', 'MC', 'SM', 'VA', 'AD', 'ME', 'XK']
  },
  FJD: { pais: 'FJ' }, FKP: { pais: 'FK' }, GBP: { pais: 'GB', outros: ['GG', 'JE', 'IM'] },
  GEL: { pais: 'GE' }, GHS: { pais: 'GH' }, GIP: { pais: 'GI' }, GMD: { pais: 'GM' },
  GNF: { pais: 'GN' }, GTQ: { pais: 'GT' }, GYD: { pais: 'GY' }, HKD: { pais: 'HK' },
  HNL: { pais: 'HN' }, HTG: { pais: 'HT' }, HUF: { pais: 'HU' }, IDR: { pais: 'ID' },
  ILS: { pais: 'IL', outros: ['PS'] }, INR: { pais: 'IN' }, IQD: { pais: 'IQ' },
  IRR: { pais: 'IR' }, ISK: { pais: 'IS' }, JMD: { pais: 'JM' }, JOD: { pais: 'JO' },
  JPY: { pais: 'JP' }, KES: { pais: 'KE' }, KGS: { pais: 'KG' }, KHR: { pais: 'KH' },
  KMF: { pais: 'KM' }, KPW: { pais: 'KP' }, KRW: { pais: 'KR' }, KWD: { pais: 'KW' },
  KYD: { pais: 'KY' }, KZT: { pais: 'KZ' }, LAK: { pais: 'LA' }, LBP: { pais: 'LB' },
  LKR: { pais: 'LK' }, LRD: { pais: 'LR' }, LSL: { pais: 'LS' }, LYD: { pais: 'LY' },
  MAD: { pais: 'MA', outros: ['EH'] }, MDL: { pais: 'MD' }, MGA: { pais: 'MG' },
  MKD: { pais: 'MK' }, MMK: { pais: 'MM' }, MNT: { pais: 'MN' }, MOP: { pais: 'MO' },
  MRU: { pais: 'MR' }, MUR: { pais: 'MU' }, MVR: { pais: 'MV' }, MWK: { pais: 'MW' },
  MXN: { pais: 'MX' }, MYR: { pais: 'MY' }, MZN: { pais: 'MZ' }, NAD: { pais: 'NA' },
  NGN: { pais: 'NG' }, NIO: { pais: 'NI' }, NOK: { pais: 'NO', outros: ['SJ'] },
  NPR: { pais: 'NP' }, NZD: { pais: 'NZ', outros: ['CK', 'NU', 'PN', 'TK'] },
  OMR: { pais: 'OM' }, PAB: { pais: 'PA' }, PEN: { pais: 'PE' }, PGK: { pais: 'PG' },
  PHP: { pais: 'PH' }, PKR: { pais: 'PK' }, PLN: { pais: 'PL' }, PYG: { pais: 'PY' },
  QAR: { pais: 'QA' }, RON: { pais: 'RO' }, RSD: { pais: 'RS' }, RUB: { pais: 'RU' },
  RWF: { pais: 'RW' }, SAR: { pais: 'SA' }, SBD: { pais: 'SB' }, SCR: { pais: 'SC' },
  SDG: { pais: 'SD' }, SEK: { pais: 'SE' }, SGD: { pais: 'SG' }, SHP: { pais: 'SH' },
  SLE: { pais: 'SL' }, SOS: { pais: 'SO' }, SRD: { pais: 'SR' }, SSP: { pais: 'SS' },
  STN: { pais: 'ST' }, SVC: { pais: 'SV' }, SYP: { pais: 'SY' }, SZL: { pais: 'SZ' },
  THB: { pais: 'TH' }, TJS: { pais: 'TJ' }, TMT: { pais: 'TM' }, TND: { pais: 'TN' },
  TOP: { pais: 'TO' }, TRY: { pais: 'TR' }, TTD: { pais: 'TT' }, TWD: { pais: 'TW' },
  TZS: { pais: 'TZ' }, UAH: { pais: 'UA' }, UGX: { pais: 'UG' },
  USD: { pais: 'US', outros: ['EC', 'SV', 'PR', 'PA', 'TL', 'ZW', 'VG', 'TC', 'BQ', 'FM', 'MH', 'PW'] },
  UYU: { pais: 'UY' }, UZS: { pais: 'UZ' }, VES: { pais: 'VE' }, VND: { pais: 'VN' },
  VUV: { pais: 'VU' }, WST: { pais: 'WS' },
  XAF: { pais: 'CM', outros: ['CF', 'TD', 'CG', 'GQ', 'GA'] },
  XCD: { pais: 'AG', outros: ['DM', 'GD', 'KN', 'LC', 'VC', 'AI', 'MS'] },
  XOF: { pais: 'SN', outros: ['BJ', 'BF', 'CI', 'GW', 'ML', 'NE', 'TG'] },
  XPF: { pais: 'PF', outros: ['NC', 'WF'] }, YER: { pais: 'YE' }, ZAR: { pais: 'ZA' },
  ZMW: { pais: 'ZM' }, ZWL: { pais: 'ZW' }
};

/** Todos os códigos conhecidos pelo app (qualquer um pode ser a moeda de casa). */
export const CODIGOS_CONHECIDOS = Object.keys(CATALOGO);

/** As mais usadas por viajantes: aparecem primeiro no seletor. */
export const POPULARES: CodigoMoeda[] = ['USD', 'EUR', 'GBP', 'JPY', 'CNY', 'AUD', 'CAD', 'CHF', 'INR', 'MXN', 'THB', 'AED', 'BRL', 'ARS'];

// Idioma dos nomes de moedas e países. O app troca quando a pessoa muda o idioma.
let localeNomes = 'pt-BR';
let nomesMoeda = new Intl.DisplayNames(localeNomes, { type: 'currency' });
let nomesPais = new Intl.DisplayNames(localeNomes, { type: 'region' });

export function definirIdiomaMoedas(locale: string): void {
  if (locale === localeNomes) return;
  localeNomes = locale;
  nomesMoeda = new Intl.DisplayNames(locale, { type: 'currency' });
  nomesPais = new Intl.DisplayNames(locale, { type: 'region' });
  indice.clear();
}

/** Moeda usada no país (ISO 3166), para adivinhar a moeda de casa pelo idioma do aparelho. */
export function moedaDoPais(pais: string): CodigoMoeda | undefined {
  const p = pais.toUpperCase();
  for (const [codigo, e] of Object.entries(CATALOGO)) {
    if (e.pais === p) return codigo;
  }
  for (const [codigo, e] of Object.entries(CATALOGO)) {
    if (e.outros?.includes(p)) return codigo;
  }
  return undefined;
}

export function moedaConhecida(codigo: string): boolean {
  return codigo in CATALOGO;
}

export function nomeMoeda(codigo: CodigoMoeda): string {
  const nome = nomesMoeda.of(codigo) ?? codigo;
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}

export function paisBandeira(codigo: CodigoMoeda): string | undefined {
  return CATALOGO[codigo]?.pais;
}

export function paises(codigo: CodigoMoeda): string[] {
  const e = CATALOGO[codigo];
  if (!e) return [];
  return [e.pais, ...(e.outros ?? [])].map((p) => nomesPais.of(p) ?? p);
}

/** Minúsculas e sem acentos: "Japão" e "japao" viram a mesma coisa. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

const indice = new Map<string, { codigo: string; nome: string; paises: string }>();
function entradaIndice(codigo: string) {
  let e = indice.get(codigo);
  if (!e) {
    e = { codigo: codigo.toLowerCase(), nome: normalizar(nomeMoeda(codigo)), paises: normalizar(paises(codigo).join(' | ')) };
    indice.set(codigo, e);
  }
  return e;
}

/**
 * Filtra e ordena moedas pela busca. Ordem: código exato, código que começa com o
 * termo, nome que começa com o termo, país que começa com o termo, qualquer trecho.
 */
export function buscarMoedas(termo: string, disponiveis: CodigoMoeda[]): CodigoMoeda[] {
  const t = normalizar(termo);
  if (!t) return disponiveis;
  const pontuadas: { codigo: string; nota: number }[] = [];
  for (const codigo of disponiveis) {
    const e = entradaIndice(codigo);
    const palavras = (s: string) => s.split(/[\s|()-]+/);
    let nota = 0;
    if (e.codigo === t) nota = 100;
    else if (e.codigo.startsWith(t)) nota = 80;
    else if (e.nome.startsWith(t)) nota = 70;
    else if (palavras(e.nome).some((p) => p.startsWith(t))) nota = 60;
    else if (e.paises.split(' | ').some((p) => p.startsWith(t))) nota = 55;
    else if (palavras(e.paises).some((p) => p.startsWith(t))) nota = 45;
    else if (e.nome.includes(t) || e.paises.includes(t)) nota = 20;
    if (nota > 0) pontuadas.push({ codigo, nota });
  }
  return pontuadas
    .sort((a, b) => b.nota - a.nota || posicaoPopular(a.codigo) - posicaoPopular(b.codigo) || a.codigo.localeCompare(b.codigo))
    .map((p) => p.codigo);
}

function posicaoPopular(codigo: string): number {
  const i = POPULARES.indexOf(codigo);
  return i < 0 ? POPULARES.length : i;
}

/** Lista "Todas": em ordem alfabética do nome, no idioma do app. */
export function ordenarPorNome(codigos: CodigoMoeda[]): CodigoMoeda[] {
  return [...codigos].sort((a, b) => nomeMoeda(a).localeCompare(nomeMoeda(b), localeNomes));
}

import type { CSSProperties } from 'react';

// Locale dos números na tela. O app troca quando a pessoa muda o idioma.
let LOCALE = 'pt-BR';

export function definirLocale(locale: string): void {
  LOCALE = locale;
}

export function localeAtual(): string {
  return LOCALE;
}

export function moeda(valor: number, codigo: string, casas?: number): string {
  return valor.toLocaleString(LOCALE, {
    style: 'currency',
    currency: codigo,
    ...(casas !== undefined && { minimumFractionDigits: casas, maximumFractionDigits: casas })
  });
}

/** Cotação na moeda de casa, com casas suficientes para moedas "pequenas" (1 ARS = R$ 0,0045). */
export function cotacao(valor: number, casa: string): string {
  const casas = valor >= 1 ? 2 : valor >= 0.1 ? 3 : valor >= 0.01 ? 4 : 5;
  return moeda(valor, casa, casas);
}

export function porcento(fracao: number, casas = 2): string {
  return (fracao * 100).toLocaleString(LOCALE, { maximumFractionDigits: casas }) + '%';
}

/** Número para mostrar num campo de digitação, sem separador de milhar ("1250,5" ou "1250.5"). */
export function numeroParaCampo(valor: number, casas = 2): string {
  return valor.toLocaleString(LOCALE, { maximumFractionDigits: casas, useGrouping: false });
}

/** "0,00" ou "0.00", conforme o idioma. */
export function zeroCampo(): string {
  return (0).toLocaleString(LOCALE, { minimumFractionDigits: 2 });
}

export function separadorDecimal(locale = LOCALE): ',' | '.' {
  return (1.5).toLocaleString(locale).includes(',') ? ',' : '.';
}

/**
 * Lê o que a pessoa digitou, aceitando o jeito do idioma dela e o outro:
 * em português "1.250,50", "1250,50" ou "19.99"; em inglês "1,250.50" ou "12,5".
 * Devolve NaN se não for número válido.
 */
export function lerNumero(texto: string, decimal: "," | "." = separadorDecimal()): number {
  const limpo = texto.trim().replace(/[\s\u00a0\u202f']/g, '');
  if (!limpo) return NaN;
  const temPonto = limpo.includes('.');
  const temVirgula = limpo.includes(',');
  let normalizado: string;
  if (temPonto && temVirgula) {
    // Os dois: o último é o decimal ("1.250,50" e "1,250.50").
    const dec = limpo.lastIndexOf(',') > limpo.lastIndexOf('.') ? ',' : '.';
    const milhar = dec === ',' ? '.' : ',';
    normalizado = limpo.split(milhar).join('').replace(dec, '.');
  } else if (temPonto || temVirgula) {
    const sep = temPonto ? '.' : ',';
    // Grupos de 3 com o separador que NÃO é o decimal do idioma: é milhar ("1.250" em pt, "1,250" em en).
    const soMilhar =
      new RegExp(`^\\d{1,3}(\\${sep}\\d{3})+$`).test(limpo) ||
      // Agrupamento indiano: 1,00,000 = cem mil.
      (sep === ',' && /^\d{1,2}(,\d{2})+,\d{3}$/.test(limpo));
    normalizado = sep !== decimal && soMilhar ? limpo.split(sep).join('') : limpo.replace(sep, '.');
  } else {
    normalizado = limpo;
  }
  return /^\d+(\.\d+)?$/.test(normalizado) ? Number(normalizado) : NaN;
}

/** Preenche a trilha do controle deslizante até o valor atual (usado no CSS como --progresso). */
export function estiloFaixa(valor: number, maximo: number): CSSProperties {
  return { '--progresso': `${Math.min(100, (valor / maximo) * 100)}%` } as CSSProperties;
}

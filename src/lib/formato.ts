import type { CSSProperties } from 'react';

export function moeda(valor: number, codigo: string, casas?: number): string {
  return valor.toLocaleString('pt-BR', {
    style: 'currency',
    currency: codigo,
    ...(casas !== undefined && { minimumFractionDigits: casas, maximumFractionDigits: casas })
  });
}

/** Cotação em reais com casas suficientes para moedas "pequenas" (1 ARS = R$ 0,0045). */
export function cotacao(valorEmReais: number): string {
  const casas = valorEmReais >= 1 ? 2 : valorEmReais >= 0.1 ? 3 : valorEmReais >= 0.01 ? 4 : 5;
  return moeda(valorEmReais, 'BRL', casas);
}

export function porcento(fracao: number, casas = 2): string {
  return (fracao * 100).toLocaleString('pt-BR', { maximumFractionDigits: casas }) + '%';
}

/** Aceita "1.250,50", "1250,50" ou "1250.50". Devolve NaN se não for número válido. */
export function lerNumero(texto: string): number {
  const limpo = texto.trim().replace(/\s/g, '');
  if (!limpo) return NaN;
  // Com vírgula, ela é o decimal e os pontos são milhar ("1.250,50").
  // Sem vírgula, "1.250" ou "12.500.000" (grupos de 3) são milhar; senão o ponto é decimal ("19.99").
  const soMilhar = /^\d{1,3}(\.\d{3})+$/.test(limpo);
  const normalizado = limpo.includes(',')
    ? limpo.replace(/\./g, '').replace(',', '.')
    : soMilhar ? limpo.replace(/\./g, '') : limpo;
  return /^\d+(\.\d+)?$/.test(normalizado) ? Number(normalizado) : NaN;
}

/** Preenche a trilha do controle deslizante até o valor atual (usado no CSS como --progresso). */
export function estiloFaixa(valor: number, maximo: number): CSSProperties {
  return { '--progresso': `${Math.min(100, (valor / maximo) * 100)}%` } as CSSProperties;
}

import { FORMAS_PAGAMENTO, type FormaPagamento } from './config';
import { arredondar, calcularCustoReal } from './custoReal';

export interface OpcaoComparada {
  forma: FormaPagamento;
  total: number;
  spread: number;
  iof: number;
  /** Quanto custa a mais que a opção mais barata (0 na mais barata). */
  aMais: number;
}

/**
 * A mesma compra paga de cada forma, da mais barata para a mais cara.
 * Usa o spread que a pessoa configurou para cada forma.
 */
export function compararFormas(
  preco: number,
  cotacao: number,
  impostoLocal: number,
  spreads: Record<FormaPagamento, number>
): OpcaoComparada[] {
  const opcoes = (Object.keys(FORMAS_PAGAMENTO) as FormaPagamento[]).map((forma) => {
    const { iof } = FORMAS_PAGAMENTO[forma];
    const spread = spreads[forma];
    const { total } = calcularCustoReal({ preco, cotacao, impostoLocal, spread, iof });
    return { forma, total, spread, iof, aMais: 0 };
  });
  // Ordem estável: em empate, mantém a ordem da tabela de formas.
  opcoes.sort((a, b) => a.total - b.total);
  const menor = opcoes[0].total;
  return opcoes.map((o) => ({ ...o, aMais: arredondar(o.total - menor) }));
}

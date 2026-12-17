// Motor de cálculo do "custo real" de uma compra no exterior.
// Funções puras, sem acesso a rede ou DOM, para serem testadas e reaproveitadas
// (inclusive, no futuro, pelo assistente de IA e por um app mobile).

export interface ParametrosCusto {
  /** Preço na moeda estrangeira, como aparece na etiqueta. */
  preco: number;
  /** Cotação comercial: quantos reais vale 1 unidade da moeda estrangeira. */
  cotacao: number;
  /** Imposto local não incluso no preço (fração; 0.07 = 7%). */
  impostoLocal: number;
  /** Spread do banco/emissor sobre a cotação comercial (fração). */
  spread: number;
  /** IOF sobre o valor em reais (fração). */
  iof: number;
}

export interface ResultadoCusto {
  /** Preço com imposto local, na moeda estrangeira. */
  precoComImposto: number;
  /** Cotação efetiva cobrada (comercial + spread). */
  cotacaoEfetiva: number;
  /** Valor pela cotação comercial, sem nenhuma taxa (referência). */
  valorComercial: number;
  /** Parcelas em reais que somam o total. */
  parcelas: {
    base: number;
    impostoLocal: number;
    spread: number;
    iof: number;
  };
  total: number;
  /** Quanto o total supera o valor comercial (fração). */
  acrescimo: number;
}

/** Arredonda ao centavo, evitando erros de ponto flutuante como 1.005 → 1.00. */
export function arredondar(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

function validar(nome: string, valor: number, { positivo = false } = {}) {
  if (!Number.isFinite(valor) || valor < 0 || (positivo && valor === 0)) {
    throw new RangeError(`Parâmetro inválido: ${nome} = ${valor}`);
  }
}

export function calcularCustoReal(p: ParametrosCusto): ResultadoCusto {
  validar('preco', p.preco);
  validar('cotacao', p.cotacao, { positivo: true });
  validar('impostoLocal', p.impostoLocal);
  validar('spread', p.spread);
  validar('iof', p.iof);

  const precoComImposto = p.preco * (1 + p.impostoLocal);
  const cotacaoEfetiva = p.cotacao * (1 + p.spread);

  // Ordem dos acréscimos: imposto local (na loja) → spread (na conversão) → IOF (sobre o valor em reais).
  const base = p.preco * p.cotacao;
  const comImposto = precoComImposto * p.cotacao;
  const comSpread = precoComImposto * cotacaoEfetiva;
  const total = comSpread * (1 + p.iof);

  const parcelas = {
    base: arredondar(base),
    impostoLocal: arredondar(comImposto - base),
    spread: arredondar(comSpread - comImposto),
    iof: arredondar(total - comSpread)
  };
  // O total exibido é a soma das parcelas arredondadas, para a conta "fechar" na tela.
  const totalArredondado = arredondar(parcelas.base + parcelas.impostoLocal + parcelas.spread + parcelas.iof);

  return {
    precoComImposto: arredondar(precoComImposto),
    cotacaoEfetiva,
    valorComercial: arredondar(base),
    parcelas,
    total: totalArredondado,
    acrescimo: base > 0 ? totalArredondado / arredondar(base) - 1 : 0
  };
}

/**
 * Caminho inverso: com X reais, quanto se consegue gastar lá fora
 * depois de spread e IOF (sem imposto local).
 */
export function quantoRende(reais: number, cotacao: number, spread: number, iof: number): number {
  validar('reais', reais);
  validar('cotacao', cotacao, { positivo: true });
  validar('spread', spread);
  validar('iof', iof);
  return arredondar(reais / (1 + iof) / (cotacao * (1 + spread)));
}

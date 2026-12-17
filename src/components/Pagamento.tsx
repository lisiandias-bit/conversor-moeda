import type { ReactNode } from 'react';
import { FORMAS_PAGAMENTO, type FormaPagamento } from '../lib/config';
import { estiloFaixa, porcento } from '../lib/formato';
import { IconeCartao, IconeCheck, IconeGlobo, IconeNotas } from './Icones';

interface Props {
  forma: FormaPagamento;
  spread: number;
  onForma: (forma: FormaPagamento) => void;
  onSpread: (spread: number) => void;
}

export const ICONES_FORMA: Record<FormaPagamento, ReactNode> = {
  credito: <IconeCartao />,
  debito: <IconeGlobo />,
  especie: <IconeNotas />
};

export const NOME_CURTO: Record<FormaPagamento, string> = {
  credito: 'Crédito',
  debito: 'Conta global',
  especie: 'Espécie'
};

// Escolha da forma de pagamento (define o IOF) e do spread do banco do usuário.
export function Pagamento({ forma, spread, onForma, onSpread }: Props) {
  const perfil = FORMAS_PAGAMENTO[forma];
  return (
    <fieldset className="vidro bloco">
      <legend className="titulo-bloco">Como você vai pagar?</legend>
      <div className="tiles" role="radiogroup" aria-label="Forma de pagamento">
        {(Object.keys(FORMAS_PAGAMENTO) as FormaPagamento[]).map((chave) => (
          <button
            key={chave}
            type="button"
            role="radio"
            aria-checked={forma === chave}
            className="tile"
            onClick={() => onForma(chave)}
          >
            <span className="tile-icone">{ICONES_FORMA[chave]}</span>
            <span>{NOME_CURTO[chave]}</span>
            <span className="tile-check" aria-hidden="true"><IconeCheck /></span>
          </button>
        ))}
      </div>
      <p className="nota">
        {perfil.descricao} · IOF {porcento(perfil.iof)}
      </p>

      {/* O spread é um ajuste fino: fica recolhido, com o valor atual visível. */}
      <details className="ajuste">
        <summary>
          <span>Ajustar taxa do banco</span>
          <span className="ajuste-valor">spread {porcento(spread, 2)}</span>
        </summary>
        <label className="faixa">
          <span>
            Spread do seu banco <strong>{porcento(spread, 2)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={0.08}
            step={0.0025}
            value={spread}
            onChange={(e) => onSpread(Number(e.target.value))}
            aria-valuetext={porcento(spread, 2)}
            style={estiloFaixa(spread, 0.08)}
          />
        </label>
        <p className="nota">É a diferença entre a cotação comercial e a que o seu banco cobra. Confira no app do banco.</p>
      </details>
    </fieldset>
  );
}

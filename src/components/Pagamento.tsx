import { FORMAS_PAGAMENTO, type FormaPagamento } from '../lib/config';
import { porcento } from '../lib/formato';

interface Props {
  forma: FormaPagamento;
  spread: number;
  onForma: (forma: FormaPagamento) => void;
  onSpread: (spread: number) => void;
}

// Escolha da forma de pagamento (define o IOF) e do spread do banco do usuário.
export function Pagamento({ forma, spread, onForma, onSpread }: Props) {
  const perfil = FORMAS_PAGAMENTO[forma];
  return (
    <fieldset className="grupo">
      <legend>Como você vai pagar?</legend>
      <div className="segmentos" role="radiogroup" aria-label="Forma de pagamento">
        {(Object.keys(FORMAS_PAGAMENTO) as FormaPagamento[]).map((chave) => (
          <button
            key={chave}
            type="button"
            role="radio"
            aria-checked={forma === chave}
            className="segmento"
            onClick={() => onForma(chave)}
          >
            {FORMAS_PAGAMENTO[chave].nome}
          </button>
        ))}
      </div>
      <p className="nota">
        {perfil.descricao} · IOF {porcento(perfil.iof)}
      </p>

      <label className="faixa">
        <span>
          Spread do seu banco <strong>{porcento(spread, 1)}</strong>
        </span>
        <input
          type="range"
          min={0}
          max={0.08}
          step={0.0025}
          value={spread}
          onChange={(e) => onSpread(Number(e.target.value))}
          aria-valuetext={porcento(spread, 1)}
        />
      </label>
      <p className="nota">Diferença entre a cotação comercial e a que o seu banco cobra.</p>
    </fieldset>
  );
}

import { useState, type ReactNode } from 'react';
import { CODIGOS, FORMAS_PAGAMENTO, MOEDAS, type FormaPagamento } from '../lib/config';
import type { Taxas } from '../lib/cotacoes';
import { quantoRende } from '../lib/custoReal';
import { lerNumero, moeda } from '../lib/formato';

interface Props {
  taxas: Taxas;
  forma: FormaPagamento;
  spread: number;
  pagamento: ReactNode;
}

// "Com R$ X, quanto eu tenho em cada moeda?" — pela cotação comercial e já descontando spread e IOF.
export function MultiMoedas({ taxas, forma, spread, pagamento }: Props) {
  const [texto, setTexto] = useState('1.000');
  const reais = lerNumero(texto);
  const iof = FORMAS_PAGAMENTO[forma].iof;
  const valido = Number.isFinite(reais);

  return (
    <div className="duas-colunas">
      <div className="coluna">
        <section className="vidro bloco" aria-labelledby="titulo-multi">
          <h2 id="titulo-multi" className="titulo-bloco">Quanto rendem seus reais</h2>
          <label className="campo-grande">
            <span className="sr-only">Valor em reais</span>
            <span className="prefixo" aria-hidden="true">R$</span>
            <input
              inputMode="decimal"
              placeholder="0,00"
              autoComplete="off"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              aria-invalid={texto.trim() !== '' && !valido}
            />
          </label>
        </section>
        {pagamento}
      </div>

      <aside className="coluna-resultado" aria-label="Resultado por moeda">
        <div className="cabecalho-lista">
          <span>Moeda</span>
          <span>Com taxas · comercial</span>
        </div>
        <ul className="extrato">
          {CODIGOS.map((c) => {
            const cotacao = taxas[c];
            if (!cotacao) return null;
            return (
              <li key={c}>
                <span className="extrato-icone bandeira-grande" aria-hidden="true">{MOEDAS[c].bandeira}</span>
                <span className="extrato-texto">
                  {MOEDAS[c].nome}
                  <small>1 {c} = {moeda(cotacao, 'BRL')}</small>
                </span>
                <span className="extrato-valor">
                  <strong>{valido ? moeda(quantoRende(reais, cotacao, spread, iof), c) : '—'}</strong>
                  <small>{valido ? moeda(reais / cotacao, c) : '—'} comercial</small>
                </span>
              </li>
            );
          })}
        </ul>
        <p className="nota">“Com taxas” já desconta spread e IOF de {FORMAS_PAGAMENTO[forma].nome.toLowerCase()}.</p>
      </aside>
    </div>
  );
}

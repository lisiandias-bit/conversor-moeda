import { useState } from 'react';
import { CODIGOS, FORMAS_PAGAMENTO, MOEDAS, type FormaPagamento } from '../lib/config';
import type { Taxas } from '../lib/cotacoes';
import { quantoRende } from '../lib/custoReal';
import { lerNumero, moeda } from '../lib/formato';

interface Props {
  taxas: Taxas;
  forma: FormaPagamento;
  spread: number;
}

// "Com R$ X, quanto eu tenho em cada moeda?" — pela cotação comercial e já descontando spread e IOF.
export function MultiMoedas({ taxas, forma, spread }: Props) {
  const [texto, setTexto] = useState('1.000');
  const reais = lerNumero(texto);
  const iof = FORMAS_PAGAMENTO[forma].iof;
  const valido = Number.isFinite(reais);

  return (
    <section aria-labelledby="titulo-multi">
      <h2 id="titulo-multi">Quanto rendem seus reais</h2>
      <label className="campo">
        <span>Valor em reais</span>
        <input
          inputMode="decimal"
          placeholder="R$ 0,00"
          autoComplete="off"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          aria-invalid={texto.trim() !== '' && !valido}
        />
      </label>

      <table className="tabela">
        <thead>
          <tr>
            <th scope="col">Moeda</th>
            <th scope="col">Comercial</th>
            <th scope="col">Com taxas ({FORMAS_PAGAMENTO[forma].nome.toLowerCase()})</th>
          </tr>
        </thead>
        <tbody>
          {CODIGOS.map((c) => {
            const cotacao = taxas[c];
            if (!cotacao) return null;
            return (
              <tr key={c}>
                <th scope="row">
                  <span aria-hidden="true">{MOEDAS[c].bandeira}</span> {MOEDAS[c].nome}
                  <small>1 {c} = {moeda(cotacao, 'BRL')}</small>
                </th>
                <td>{valido ? moeda(reais / cotacao, c) : '—'}</td>
                <td className="destaque">{valido ? moeda(quantoRende(reais, cotacao, spread, iof), c) : '—'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

import { useState } from 'react';
import { CODIGOS, FORMAS_PAGAMENTO, MOEDAS, PRESETS_IMPOSTO, type CodigoMoeda, type FormaPagamento } from '../lib/config';
import type { Taxas } from '../lib/cotacoes';
import { calcularCustoReal } from '../lib/custoReal';
import { lerNumero, moeda, porcento } from '../lib/formato';

interface Props {
  taxas: Taxas;
  forma: FormaPagamento;
  spread: number;
}

// "Quanto isto custa de verdade em reais?" — preço da etiqueta + imposto local + spread + IOF.
export function CustoReal({ taxas, forma, spread }: Props) {
  const [precoTexto, setPrecoTexto] = useState('');
  const [codigo, setCodigo] = useState<CodigoMoeda>('USD');
  const [imposto, setImposto] = useState(0);
  // Guarda qual atalho foi clicado: dois atalhos podem ter a mesma taxa (EUA média e Flórida).
  const [presetRotulo, setPresetRotulo] = useState<string | null>(PRESETS_IMPOSTO[0].rotulo);
  const [brasilTexto, setBrasilTexto] = useState('');

  const preco = lerNumero(precoTexto);
  const precoBrasil = lerNumero(brasilTexto);
  const cotacao = taxas[codigo];
  const invalido = precoTexto.trim() !== '' && Number.isNaN(preco);

  const resultado =
    Number.isFinite(preco) && cotacao
      ? calcularCustoReal({ preco, cotacao, impostoLocal: imposto, spread, iof: FORMAS_PAGAMENTO[forma].iof })
      : null;

  const presetAtivo = PRESETS_IMPOSTO.find((p) => p.rotulo === presetRotulo);

  return (
    <section aria-labelledby="titulo-custo">
      <h2 id="titulo-custo">Custo real de uma compra</h2>

      <div className="linha-preco">
        <label className="campo">
          <span>Preço na etiqueta</span>
          <input
            inputMode="decimal"
            placeholder="0,00"
            autoComplete="off"
            value={precoTexto}
            onChange={(e) => setPrecoTexto(e.target.value)}
            aria-invalid={invalido}
            aria-describedby="erro-preco"
          />
        </label>
        <label className="campo campo-moeda">
          <span>Moeda</span>
          <select value={codigo} onChange={(e) => setCodigo(e.target.value as CodigoMoeda)}>
            {CODIGOS.map((c) => (
              <option key={c} value={c}>
                {MOEDAS[c].bandeira} {c}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p id="erro-preco" className="erro" role="alert">
        {invalido ? 'Digite só números. Exemplo: 120 ou 1.250,50.' : ''}
      </p>

      <fieldset className="grupo">
        <legend>Imposto local (não incluso na etiqueta)</legend>
        <div className="chips">
          {PRESETS_IMPOSTO.map((p) => (
            <button
              key={p.rotulo}
              type="button"
              className="chip"
              aria-pressed={presetAtivo === p}
              onClick={() => {
                setImposto(p.taxa);
                setPresetRotulo(p.rotulo);
              }}
            >
              {p.rotulo}
            </button>
          ))}
        </div>
        <label className="faixa">
          <span>
            Outro valor <strong>{porcento(imposto, 3)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={0.25}
            step={0.0025}
            value={imposto}
            onChange={(e) => {
              setImposto(Number(e.target.value));
              setPresetRotulo(null);
            }}
            aria-valuetext={porcento(imposto, 3)}
          />
        </label>
        {presetAtivo?.nota && <p className="nota">{presetAtivo.nota}</p>}
      </fieldset>

      {resultado && cotacao && (
        <div className="resultado" aria-live="polite">
          <p className="rotulo">Você paga de verdade</p>
          <p className="total">{moeda(resultado.total, 'BRL')}</p>
          <p className="nota">
            {porcento(resultado.acrescimo, 1)} acima da cotação comercial ({moeda(resultado.valorComercial, 'BRL')})
          </p>

          <dl className="parcelas">
            <div>
              <dt>Preço × cotação comercial ({moeda(cotacao, 'BRL')})</dt>
              <dd>{moeda(resultado.parcelas.base, 'BRL')}</dd>
            </div>
            {resultado.parcelas.impostoLocal > 0 && (
              <div>
                <dt>Imposto local ({porcento(imposto, 3)})</dt>
                <dd>+ {moeda(resultado.parcelas.impostoLocal, 'BRL')}</dd>
              </div>
            )}
            <div>
              <dt>Spread do banco ({porcento(spread, 1)})</dt>
              <dd>+ {moeda(resultado.parcelas.spread, 'BRL')}</dd>
            </div>
            <div>
              <dt>IOF ({porcento(FORMAS_PAGAMENTO[forma].iof)})</dt>
              <dd>+ {moeda(resultado.parcelas.iof, 'BRL')}</dd>
            </div>
          </dl>

          <label className="campo comparar">
            <span>Comparar com o preço no Brasil (opcional)</span>
            <input
              inputMode="decimal"
              placeholder="R$ 0,00"
              autoComplete="off"
              value={brasilTexto}
              onChange={(e) => setBrasilTexto(e.target.value)}
            />
          </label>
          {Number.isFinite(precoBrasil) && precoBrasil > 0 && (
            <p className={`veredito ${resultado.total < precoBrasil ? 'bom' : 'ruim'}`}>
              {resultado.total < precoBrasil
                ? `Lá fora sai ${moeda(precoBrasil - resultado.total, 'BRL')} mais barato (${porcento(1 - resultado.total / precoBrasil, 1)}).`
                : resultado.total > precoBrasil
                  ? `No Brasil sai ${moeda(resultado.total - precoBrasil, 'BRL')} mais barato.`
                  : 'Dá empate.'}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

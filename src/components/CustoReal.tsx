import { useState, type ReactNode } from 'react';
import { CODIGOS, FORMAS_PAGAMENTO, MOEDAS, PRESETS_IMPOSTO, type CodigoMoeda, type FormaPagamento } from '../lib/config';
import type { Taxas } from '../lib/cotacoes';
import { calcularCustoReal } from '../lib/custoReal';
import { estiloFaixa, lerNumero, moeda, porcento } from '../lib/formato';
import { IconeBanco, IconeEtiqueta, IconeRecibo, IconeTroca } from './Icones';

interface Props {
  taxas: Taxas;
  forma: FormaPagamento;
  spread: number;
  /** Bloco de forma de pagamento, exibido na coluna de controles. */
  pagamento: ReactNode;
}

// "Quanto isto custa de verdade em reais?" — preço da etiqueta + imposto local + spread + IOF.
export function CustoReal({ taxas, forma, spread, pagamento }: Props) {
  const [precoTexto, setPrecoTexto] = useState('');
  const [codigo, setCodigo] = useState<CodigoMoeda>('USD');
  const [imposto, setImposto] = useState(0);
  // Guarda qual atalho foi clicado: dois atalhos podem ter a mesma taxa (EUA média e Flórida).
  const [presetRotulo, setPresetRotulo] = useState<string | null>(PRESETS_IMPOSTO[0].rotulo);
  const [brasilTexto, setBrasilTexto] = useState('');

  const preco = lerNumero(precoTexto);
  const precoBrasil = lerNumero(brasilTexto);
  const cotacao = taxas[codigo];
  const iof = FORMAS_PAGAMENTO[forma].iof;
  const invalido = precoTexto.trim() !== '' && Number.isNaN(preco);

  const resultado =
    Number.isFinite(preco) && cotacao
      ? calcularCustoReal({ preco, cotacao, impostoLocal: imposto, spread, iof })
      : null;

  const presetAtivo = PRESETS_IMPOSTO.find((p) => p.rotulo === presetRotulo);

  return (
    <div className="duas-colunas">
      <div className="coluna">
        <section className="vidro bloco" aria-labelledby="titulo-custo">
          <h2 id="titulo-custo" className="titulo-bloco">Preço na etiqueta</h2>

          <div className="moedas" role="radiogroup" aria-label="Moeda da etiqueta">
            {CODIGOS.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={codigo === c}
                className="pilula-moeda"
                onClick={() => setCodigo(c)}
              >
                <span className="bandeira" aria-hidden="true">{MOEDAS[c].bandeira}</span>
                {c}
              </button>
            ))}
          </div>

          <label className="campo-grande">
            <span className="sr-only">Preço em {MOEDAS[codigo].nome}</span>
            <span className="prefixo" aria-hidden="true">{codigo}</span>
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
          <p id="erro-preco" className="erro" role="alert">
            {invalido ? 'Digite só números. Exemplo: 120 ou 1.250,50.' : ''}
          </p>
        </section>

        {pagamento}

        <fieldset className="vidro bloco">
          <legend className="titulo-bloco">Imposto local fora da etiqueta</legend>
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
              style={estiloFaixa(imposto, 0.25)}
            />
          </label>
          {presetAtivo?.nota && <p className="nota">{presetAtivo.nota}</p>}
        </fieldset>
      </div>

      <aside className="coluna-resultado" aria-live="polite" aria-label="Resultado">
        <div className="cartao-saldo">
          <p className="rotulo">Você paga de verdade</p>
          <p className="total">
            {resultado ? moeda(resultado.total, 'BRL') : <span className="vazio">R$ —</span>}
          </p>
          <p className="sub">
            {resultado && resultado.valorComercial > 0
              ? `${porcento(resultado.acrescimo, 1)} acima do câmbio comercial`
              : 'Digite o preço da etiqueta para calcular'}
          </p>
        </div>

        {resultado && cotacao && (
          <>
            <ul className="extrato">
              <li>
                <span className="extrato-icone"><IconeEtiqueta /></span>
                <span className="extrato-texto">
                  Preço no câmbio comercial
                  <small>1 {codigo} = {moeda(cotacao, 'BRL')}</small>
                </span>
                <span className="extrato-valor">{moeda(resultado.parcelas.base, 'BRL')}</span>
              </li>
              {resultado.parcelas.impostoLocal > 0 && (
                <li>
                  <span className="extrato-icone"><IconeRecibo /></span>
                  <span className="extrato-texto">
                    Imposto local
                    <small>{porcento(imposto, 3)} sobre o preço</small>
                  </span>
                  <span className="extrato-valor">+ {moeda(resultado.parcelas.impostoLocal, 'BRL')}</span>
                </li>
              )}
              <li>
                <span className="extrato-icone"><IconeTroca /></span>
                <span className="extrato-texto">
                  Spread do banco
                  <small>{porcento(spread, 2)} sobre o câmbio</small>
                </span>
                <span className="extrato-valor">+ {moeda(resultado.parcelas.spread, 'BRL')}</span>
              </li>
              <li>
                <span className="extrato-icone"><IconeBanco /></span>
                <span className="extrato-texto">
                  IOF
                  <small>{porcento(iof)} · {FORMAS_PAGAMENTO[forma].nome.toLowerCase()}</small>
                </span>
                <span className="extrato-valor">+ {moeda(resultado.parcelas.iof, 'BRL')}</span>
              </li>
            </ul>

            <div className="vidro bloco">
              <label className="campo">
                <span>Comparar com o preço no Brasil</span>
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
          </>
        )}
      </aside>
    </div>
  );
}

import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { FORMAS_PAGAMENTO, presetsImposto, type CodigoMoeda, type FormaPagamento } from '../lib/config';
import type { Taxas } from '../lib/cotacoes';
import { calcularCustoReal } from '../lib/custoReal';
import { compararFormas } from '../lib/comparar';
import { lerEtiqueta } from '../lib/etiqueta';
import { novoId, type Gasto } from '../lib/viagem';
import { EVENTO_RESTANTES } from './Assistente';
import { cotacao as fmtCotacao, estiloFaixa, lerNumero, moeda, porcento } from '../lib/formato';
import { nomeMoeda } from '../lib/moedas';
import { IconeBanco, IconeCamera, IconeCheck, IconeEtiqueta, IconeMala, IconeRecibo, IconeTroca } from './Icones';
import { SeletorMoeda } from './SeletorMoeda';
import { ICONES_FORMA, NOME_CURTO } from './Pagamento';

interface Props {
  taxas: Taxas;
  disponiveis: CodigoMoeda[];
  forma: FormaPagamento;
  spread: number;
  /** Spread configurado para cada forma, para comparar as três. */
  spreads: Record<FormaPagamento, number>;
  onForma: (forma: FormaPagamento) => void;
  /** Guarda a compra na lista da viagem. */
  onAdicionarGasto: (gasto: Gasto) => void;
  onVerViagem: () => void;
  /** Bloco de forma de pagamento, exibido entre o resultado e o imposto. */
  pagamento: ReactNode;
}

const CHAVE_MOEDA = 'cambio:moeda';

function moedaInicial(disponiveis: string[]): string {
  const salva = localStorage.getItem(CHAVE_MOEDA);
  return salva && disponiveis.includes(salva) ? salva : 'USD';
}

// "Quanto isto custa de verdade em reais?": preço da etiqueta + imposto local + spread + IOF.
export function CustoReal({ taxas, disponiveis, forma, spread, spreads, onForma, onAdicionarGasto, onVerViagem, pagamento }: Props) {
  const [precoTexto, setPrecoTexto] = useState('');
  const [codigo, setCodigo] = useState(() => moedaInicial(disponiveis));
  const [imposto, setImposto] = useState(() => presetsImposto(codigo)[0].taxa);
  // Guarda qual atalho foi clicado: dois atalhos podem ter a mesma taxa.
  const [presetRotulo, setPresetRotulo] = useState<string | null>(() => presetsImposto(codigo)[0].rotulo);
  const [brasilTexto, setBrasilTexto] = useState('');
  // Foto da etiqueta
  const campoFoto = useRef<HTMLInputElement>(null);
  const [lendoFoto, setLendoFoto] = useState(false);
  const [avisoFoto, setAvisoFoto] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  // Viagem
  const [descricao, setDescricao] = useState('');
  const [adicionado, setAdicionado] = useState<string | null>(null);

  const presets = presetsImposto(codigo);
  const preco = lerNumero(precoTexto);
  const precoBrasil = lerNumero(brasilTexto);
  const cotacao = taxas[codigo];
  const iof = FORMAS_PAGAMENTO[forma].iof;
  const invalido = precoTexto.trim() !== '' && Number.isNaN(preco);

  const resultado =
    Number.isFinite(preco) && cotacao
      ? calcularCustoReal({ preco, cotacao, impostoLocal: imposto, spread, iof })
      : null;

  const comparacao = resultado && preco > 0 ? compararFormas(preco, cotacao, imposto, spreads) : null;
  const empate = comparacao ? comparacao[comparacao.length - 1].aMais === 0 : false;
  const mesmoIof = comparacao ? comparacao.every((o) => o.iof === comparacao[0].iof) : false;

  const presetAtivo = presets.find((p) => p.rotulo === presetRotulo);

  async function aoEscolherFoto(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = ''; // permite escolher a mesma foto de novo
    if (!arquivo) return;
    setLendoFoto(true);
    setAvisoFoto(null);
    try {
      const leitura = await lerEtiqueta(arquivo, codigo);
      window.dispatchEvent(new CustomEvent(EVENTO_RESTANTES, { detail: leitura.restantes }));
      setPrecoTexto(leitura.preco.toLocaleString('pt-BR', { maximumFractionDigits: 2, useGrouping: false }));
      setAdicionado(null);
      if (leitura.descricao) setDescricao(leitura.descricao);
      let aviso = `Lido da foto${leitura.descricao ? `: ${leitura.descricao}` : ''}. Confira o valor e a moeda.`;
      if (leitura.moeda && leitura.moeda !== codigo) {
        if (disponiveis.includes(leitura.moeda)) trocarMoeda(leitura.moeda);
        else aviso = `A etiqueta parece estar em ${leitura.moeda}, mas não tenho cotação dessa moeda. Escolha a moeda à mão.`;
      }
      setAvisoFoto({ tipo: 'ok', texto: aviso });
    } catch (falha) {
      const restantes = (falha as { restantes?: number | null }).restantes;
      if (typeof restantes === 'number') window.dispatchEvent(new CustomEvent(EVENTO_RESTANTES, { detail: restantes }));
      setAvisoFoto({ tipo: 'erro', texto: falha instanceof Error ? falha.message : 'Não foi possível ler a foto.' });
    } finally {
      setLendoFoto(false);
    }
  }

  function adicionarViagem() {
    if (!resultado || !(preco > 0)) return;
    const id = novoId();
    onAdicionarGasto({
      id,
      data: new Date().toISOString(),
      descricao: descricao.trim().slice(0, 60) || null,
      preco,
      moeda: codigo,
      forma,
      total: resultado.total,
      base: resultado.parcelas.base,
      imposto: resultado.parcelas.impostoLocal,
      taxas: Math.round((resultado.parcelas.spread + resultado.parcelas.iof) * 100) / 100
    });
    setAdicionado(id);
    setDescricao('');
  }

  function trocarMoeda(nova: string) {
    setCodigo(nova);
    localStorage.setItem(CHAVE_MOEDA, nova);
    // O imposto depende do país: ao trocar de moeda, volta ao primeiro atalho dela.
    const primeiro = presetsImposto(nova)[0];
    setImposto(primeiro.taxa);
    setPresetRotulo(primeiro.rotulo);
  }

  return (
    <div className="layout-custo">
      <section className="vidro bloco area-preco" aria-labelledby="titulo-custo">
        <h2 id="titulo-custo" className="titulo-bloco">Preço na etiqueta</h2>

        <div className="campo-valor" data-invalido={invalido || undefined}>
          <SeletorMoeda disponiveis={disponiveis} taxas={taxas} valor={codigo} onEscolher={trocarMoeda} />
          <label className="campo-valor-entrada">
            <span className="sr-only">Preço em {nomeMoeda(codigo)}</span>
            <input
              inputMode="decimal"
              placeholder="0,00"
              autoComplete="off"
              enterKeyHint="done"
              value={precoTexto}
              onChange={(e) => setPrecoTexto(e.target.value)}
              aria-invalid={invalido}
              aria-describedby="erro-preco"
              onInput={() => setAdicionado(null)}
            />
          </label>
          <button
            type="button"
            className={`icone-botao camera${lendoFoto ? ' lendo' : ''}`}
            onClick={() => campoFoto.current?.click()}
            disabled={lendoFoto}
            aria-label={lendoFoto ? 'Lendo a etiqueta…' : 'Ler o preço de uma foto da etiqueta'}
            title="Foto da etiqueta"
          >
            <IconeCamera />
          </button>
          <input ref={campoFoto} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void aoEscolherFoto(e)} />
        </div>
        {(lendoFoto || avisoFoto) && (
          <p className={`aviso-foto${avisoFoto?.tipo === 'erro' ? ' erro-foto' : ''}`} role="status">
            {lendoFoto ? 'Lendo a etiqueta…' : avisoFoto?.texto}
          </p>
        )}
        <p className="nota-linha">
          <span>{nomeMoeda(codigo)}</span>
          {cotacao ? <span>1 {codigo} = {fmtCotacao(cotacao)}</span> : null}
        </p>
        <p id="erro-preco" className="erro" role="alert">
          {invalido ? 'Digite só números. Exemplo: 120 ou 1.250,50.' : ''}
        </p>
      </section>

      <aside className="area-resultado coluna-resultado" aria-live="polite" aria-label="Resultado">
        <div className={`cartao-saldo${resultado ? '' : ' vazio'}`}>
          <p className="rotulo">Você paga de verdade</p>
          {resultado ? (
            <>
              <p className="total">{moeda(resultado.total, 'BRL')}</p>
              <p className="sub">
                {resultado.valorComercial > 0
                  ? `+${porcento(resultado.acrescimo, 1)} sobre o câmbio comercial`
                  : 'Sem custo'}
              </p>
            </>
          ) : (
            <p className="dica-vazio">Digite o preço da etiqueta para ver o valor final na fatura, já com IOF e taxas.</p>
          )}
        </div>

        {resultado && preco > 0 && (
          <div className="adicionar-viagem">
            {adicionado ? (
              <p className="adicionado" role="status">
                <IconeCheck /> Guardado na viagem.
                <button type="button" className="link" onClick={onVerViagem}>
                  Ver gastos
                </button>
              </p>
            ) : (
              <>
                <label className="sr-only" htmlFor="descricao-gasto">O que você está comprando (opcional)</label>
                <input
                  id="descricao-gasto"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="O que é? (opcional)"
                  maxLength={60}
                  autoComplete="off"
                />
                <button type="button" className="botao-viagem" onClick={adicionarViagem}>
                  <IconeMala /> Guardar na viagem
                </button>
              </>
            )}
          </div>
        )}

        {resultado && cotacao && (
          <>
            <ul className="extrato">
              <li>
                <span className="extrato-icone"><IconeEtiqueta /></span>
                <span className="extrato-texto">
                  Câmbio comercial
                  <small>1 {codigo} = {fmtCotacao(cotacao)}</small>
                </span>
                <span className="extrato-valor">{moeda(resultado.parcelas.base, 'BRL')}</span>
              </li>
              {resultado.parcelas.impostoLocal > 0 && (
                <li>
                  <span className="extrato-icone"><IconeRecibo /></span>
                  <span className="extrato-texto">
                    Imposto local
                    <small>{porcento(imposto, 3)} somado no caixa</small>
                  </span>
                  <span className="extrato-valor">+ {moeda(resultado.parcelas.impostoLocal, 'BRL')}</span>
                </li>
              )}
              <li>
                <span className="extrato-icone"><IconeTroca /></span>
                <span className="extrato-texto">
                  Taxa do banco (spread)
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

            {comparacao && (
              <section className="vidro bloco comparar" aria-labelledby="titulo-comparar">
                <h3 id="titulo-comparar" className="titulo-bloco">Qual forma sai mais barato?</h3>
                <ul className="comparar-lista">
                  {comparacao.map((o, i) => (
                    <li key={o.forma}>
                      <button
                        type="button"
                        className="comparar-opcao"
                        aria-pressed={forma === o.forma}
                        onClick={() => onForma(o.forma)}
                      >
                        <span className="tile-icone">{ICONES_FORMA[o.forma]}</span>
                        <span className="comparar-nome">
                          {NOME_CURTO[o.forma]}
                          <small>taxa do banco {porcento(o.spread, 2)}</small>
                        </span>
                        <span className="comparar-valor">
                          {moeda(o.total, 'BRL')}
                          {empate ? (
                            <small>mesmo valor</small>
                          ) : i === 0 ? (
                            <small className="selo">Mais barato</small>
                          ) : (
                            <small>+ {moeda(o.aMais, 'BRL')}</small>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {mesmoIof && (
                  <p className="nota">
                    O IOF é o mesmo nas três ({porcento(comparacao[0].iof)}). O que muda é a taxa do banco, que você
                    ajusta em “Ajustar taxa do banco”.
                  </p>
                )}
              </section>
            )}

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

      <div className="area-pagamento">{pagamento}</div>

      <fieldset className="vidro bloco area-imposto">
        <legend className="titulo-bloco">Imposto fora da etiqueta</legend>
        <div className="chips">
          {presets.map((p) => (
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
  );
}

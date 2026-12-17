import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { presetsImposto, type CodigoMoeda, type FormaPagamento } from '../lib/config';
import { calcularCustoReal } from '../lib/custoReal';
import { compararFormas, type OpcaoComparada } from '../lib/comparar';
import { lerEtiqueta } from '../lib/etiqueta';
import { registrar } from '../lib/metricas';
import { novoId, type Gasto } from '../lib/viagem';
import type { Tarifas } from '../lib/casa';
import { EVENTO_RESTANTES } from './Assistente';
import { cotacao as fmtCotacao, estiloFaixa, lerNumero, moeda, numeroParaCampo, porcento, zeroCampo } from '../lib/formato';
import { nomeMoeda } from '../lib/moedas';
import { useAmbiente } from './Ambiente';
import { IconeBanco, IconeCamera, IconeCheck, IconeEtiqueta, IconeMala, IconeRecibo, IconeTroca } from './Icones';
import { SeletorMoeda } from './SeletorMoeda';
import { TEXTOS_FORMA } from './Pagamento';

interface Props {
  /** Moedas estrangeiras com cotação (sem a moeda de casa). */
  disponiveis: CodigoMoeda[];
  forma: FormaPagamento;
  spread: number;
  /** Spread configurado para cada forma, para comparar as três. */
  spreads: Record<FormaPagamento, number>;
  /** Guarda a compra na lista da viagem. */
  onAdicionarGasto: (gasto: Gasto) => void;
  onVerViagem: () => void;
  /** Bloco "Como você vai pagar?", logo abaixo do total. Recebe o total de cada forma, quando já há preço. */
  pagamento: (comparacao: OpcaoComparada[] | null) => ReactNode;
}

const CHAVE_MOEDA = 'cambio:moeda';

function moedaInicial(disponiveis: string[], casa: string): string {
  const salva = localStorage.getItem(CHAVE_MOEDA);
  if (salva && disponiveis.includes(salva)) return salva;
  const padrao = casa === 'USD' ? 'EUR' : 'USD';
  return disponiveis.includes(padrao) ? padrao : disponiveis[0];
}

// "Quanto isto custa de verdade na minha moeda?": preço da etiqueta + imposto local + spread + IOF/taxa do cartão.
export function CustoReal({ disponiveis, forma, spread, spreads, onAdicionarGasto, onVerViagem, pagamento }: Props) {
  const { t, idioma, casa, cotar, tarifa, nomeTarifa } = useAmbiente();
  const [precoTexto, setPrecoTexto] = useState('');
  const [codigo, setCodigo] = useState(() => moedaInicial(disponiveis, casa));
  const [imposto, setImposto] = useState(() => presetsImposto(codigo)[0].taxa);
  // Guarda qual atalho foi clicado (pela posição, que não muda com o idioma): dois atalhos podem ter a mesma taxa.
  const [presetIndice, setPresetIndice] = useState<number | null>(0);
  const [casaTexto, setCasaTexto] = useState('');
  // Foto da etiqueta
  const campoFoto = useRef<HTMLInputElement>(null);
  const [lendoFoto, setLendoFoto] = useState(false);
  const [avisoFoto, setAvisoFoto] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null);
  // Viagem
  const [descricao, setDescricao] = useState('');
  const [adicionado, setAdicionado] = useState<string | null>(null);

  const presets = presetsImposto(codigo, idioma);
  const preco = lerNumero(precoTexto);
  const precoCasa = lerNumero(casaTexto);
  const cotacao = cotar(codigo);
  const tarifaAtual = tarifa(forma);
  const invalido = precoTexto.trim() !== '' && Number.isNaN(preco);

  const resultado =
    Number.isFinite(preco) && cotacao
      ? calcularCustoReal({ preco, cotacao, impostoLocal: imposto, spread, iof: tarifaAtual })
      : null;

  const tarifas: Tarifas = { credito: tarifa('credito'), debito: tarifa('debito'), especie: tarifa('especie') };
  const comparacao = resultado && cotacao && preco > 0 ? compararFormas(preco, cotacao, imposto, spreads, tarifas) : null;

  // Medição anônima: conta uma vez por abertura do app (ver src/lib/metricas.ts).
  const calculou = comparacao !== null;
  const contaGlobalVence = !!comparacao && comparacao[0].forma === 'debito' && comparacao.length > 1 && comparacao[1].aMais > 0;
  useEffect(() => {
    if (calculou) registrar('calculo');
  }, [calculou]);
  useEffect(() => {
    if (contaGlobalVence) registrar('contaGlobalMaisBarata');
  }, [contaGlobalVence]);

  const presetAtivo = presetIndice !== null ? presets[presetIndice] : undefined;

  async function aoEscolherFoto(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0];
    e.target.value = ''; // permite escolher a mesma foto de novo
    if (!arquivo) return;
    setLendoFoto(true);
    setAvisoFoto(null);
    try {
      const leitura = await lerEtiqueta(arquivo, codigo, idioma, t);
      window.dispatchEvent(new CustomEvent(EVENTO_RESTANTES, { detail: leitura.restantes }));
      registrar('foto');
      setPrecoTexto(numeroParaCampo(leitura.preco));
      setAdicionado(null);
      if (leitura.descricao) setDescricao(leitura.descricao);
      let aviso = t('custo.lido', { descricao: leitura.descricao ? `: ${leitura.descricao}` : '' });
      if (leitura.moeda && leitura.moeda !== codigo) {
        if (disponiveis.includes(leitura.moeda)) trocarMoeda(leitura.moeda);
        else aviso = t('custo.semCotacaoFoto', { moeda: leitura.moeda });
      }
      setAvisoFoto({ tipo: 'ok', texto: aviso });
    } catch (falha) {
      const restantes = (falha as { restantes?: number | null }).restantes;
      if (typeof restantes === 'number') window.dispatchEvent(new CustomEvent(EVENTO_RESTANTES, { detail: restantes }));
      setAvisoFoto({ tipo: 'erro', texto: falha instanceof Error ? falha.message : t('custo.erroFoto') });
    } finally {
      setLendoFoto(false);
    }
  }

  function adicionarViagem() {
    if (!resultado || !(preco > 0)) return;
    registrar('adicionarViagem');
    const id = novoId();
    onAdicionarGasto({
      id,
      casa,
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
    setImposto(presetsImposto(nova)[0].taxa);
    setPresetIndice(0);
  }

  return (
    <div className="layout-preco">
      {/* Desktop: o que a pessoa informa à esquerda (preço, imposto, como paga) e o resultado à direita,
          em colunas independentes. Celular: as colunas se desfazem e a ordem vira
          preço → total → como paga → adicionar → como a conta é feita. */}
      <div className="coluna-entrada">
        <section className="vidro bloco area-preco" aria-labelledby="titulo-custo">
          <h2 id="titulo-custo" className="titulo-bloco">{t('custo.titulo')}</h2>

          <div className="campo-valor" data-invalido={invalido || undefined}>
            <SeletorMoeda disponiveis={disponiveis} valor={codigo} onEscolher={trocarMoeda} />
            <label className="campo-valor-entrada">
              <span className="sr-only">{t('custo.precoEm', { moeda: nomeMoeda(codigo) })}</span>
              <input
                inputMode="decimal"
                placeholder={zeroCampo()}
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
              aria-label={lendoFoto ? t('custo.lendo') : t('custo.foto')}
              title={t('custo.fotoTitulo')}
            >
              <IconeCamera />
            </button>
            <input ref={campoFoto} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void aoEscolherFoto(e)} />
          </div>
          {(lendoFoto || avisoFoto) && (
            <p className={`aviso-foto${avisoFoto?.tipo === 'erro' ? ' erro-foto' : ''}`} role="status">
              {lendoFoto ? t('custo.lendo') : avisoFoto?.texto}
            </p>
          )}
          <p className="nota-linha">
            <span>{nomeMoeda(codigo)}</span>
            {cotacao ? <span>1 {codigo} = {fmtCotacao(cotacao, casa)}</span> : null}
          </p>
          <p id="erro-preco" className="erro" role="alert">
            {invalido ? t('custo.invalido') : ''}
          </p>

          {/* O imposto faz parte do preço de partida: fica junto da etiqueta, não no fim da página. */}
          <fieldset className="imposto">
            <legend>{t('imposto.titulo')}</legend>
            {presets.length > 1 && (
              <div className="chips">
                {presets.map((p, i) => (
                  <button
                    key={p.rotulo}
                    type="button"
                    className="chip"
                    aria-pressed={presetIndice === i}
                    onClick={() => {
                      setImposto(p.taxa);
                      setPresetIndice(i);
                    }}
                  >
                    {p.rotulo}
                  </button>
                ))}
              </div>
            )}
            <details className="ajuste" open={presetIndice === null || undefined}>
              <summary>
                <span>{presets.length > 1 ? t('imposto.outro') : presets[0].rotulo}</span>
                <span className="ajuste-valor">{porcento(imposto, 3)}</span>
              </summary>
              <label className="faixa">
                <span className="sr-only">{t('imposto.titulo')}</span>
                <input
                  type="range"
                  min={0}
                  max={0.25}
                  step={0.0025}
                  value={imposto}
                  onChange={(e) => {
                    setImposto(Number(e.target.value));
                    setPresetIndice(null);
                  }}
                  aria-valuetext={porcento(imposto, 3)}
                  style={estiloFaixa(imposto, 0.25)}
                />
              </label>
            </details>
            {presetAtivo?.nota && <p className="nota">{presetAtivo.nota}</p>}
          </fieldset>
        </section>
        <div className="area-pagamento">{pagamento(comparacao)}</div>
      </div>

      <aside className="coluna-saida" aria-label={t('custo.resultado')}>
        <div className={`cartao-saldo${resultado ? '' : ' vazio'}`} aria-live="polite">
          <p className="rotulo">{t('custo.voce')}</p>
          {resultado ? (
            <>
              <p className="total">{moeda(resultado.total, casa)}</p>
              <p className="sub">
                {resultado.valorComercial > 0 ? t('custo.acrescimo', { pct: porcento(resultado.acrescimo, 1) }) : t('custo.semCusto')}
              </p>
              {/* "Vale a pena comprar aqui?": a resposta mora junto do total, que é o número comparado. */}
              <div className="em-casa">
                <label htmlFor="preco-casa">{t('custo.compararCasa')}</label>
                <input
                  id="preco-casa"
                  inputMode="decimal"
                  placeholder={moeda(0, casa)}
                  autoComplete="off"
                  enterKeyHint="done"
                  value={casaTexto}
                  onChange={(e) => setCasaTexto(e.target.value)}
                  aria-describedby="nota-casa"
                />
              </div>
              {Number.isFinite(precoCasa) && precoCasa > 0 ? (
                <p id="nota-casa" className={`veredito ${resultado.total < precoCasa ? 'bom' : 'ruim'}`}>
                  {resultado.total < precoCasa
                    ? t('custo.foraMaisBarato', { valor: moeda(precoCasa - resultado.total, casa), pct: porcento(1 - resultado.total / precoCasa, 1) })
                    : resultado.total > precoCasa
                      ? t('custo.casaMaisBarato', { valor: moeda(resultado.total - precoCasa, casa) })
                      : t('custo.empate')}
                </p>
              ) : (
                <p id="nota-casa" className="em-casa-nota">{t('custo.compararCasaNota', { moeda: casa })}</p>
              )}
            </>
          ) : (
            <p className="dica-vazio">{t('custo.vazio', { tarifa: nomeTarifa })}</p>
          )}
        </div>


        {resultado && preco > 0 && (
          <div className="adicionar-viagem">
            {adicionado ? (
              <p className="adicionado" role="status">
                <IconeCheck /> {t('custo.guardado')}
                <button type="button" className="link" onClick={onVerViagem}>
                  {t('custo.verGastos')}
                </button>
              </p>
            ) : (
              <>
                <label className="sr-only" htmlFor="descricao-gasto">{t('custo.descricaoRotulo')}</label>
                <input
                  id="descricao-gasto"
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder={t('custo.descricao')}
                  maxLength={60}
                  autoComplete="off"
                />
                <button type="button" className="botao-viagem" onClick={adicionarViagem}>
                  <IconeMala /> {t('custo.guardar')}
                </button>
              </>
            )}
          </div>
        )}

        {resultado && cotacao && (
          <div className="area-detalhes">
            <section aria-labelledby="titulo-conta">
              <h3 id="titulo-conta" className="titulo-secao">{t('custo.contaTitulo')}</h3>
              <ul className="extrato">
                <li>
                  <span className="extrato-icone"><IconeEtiqueta /></span>
                  <span className="extrato-texto">
                    {t('custo.comercial')}
                    <small>1 {codigo} = {fmtCotacao(cotacao, casa)}</small>
                  </span>
                  <span className="extrato-valor">{moeda(resultado.parcelas.base, casa)}</span>
                </li>
                {resultado.parcelas.impostoLocal > 0 && (
                  <li>
                    <span className="extrato-icone"><IconeRecibo /></span>
                    <span className="extrato-texto">
                      {t('custo.imposto')}
                      <small>{t('custo.impostoNota', { pct: porcento(imposto, 3) })}</small>
                    </span>
                    <span className="extrato-valor">+ {moeda(resultado.parcelas.impostoLocal, casa)}</span>
                  </li>
                )}
                <li>
                  <span className="extrato-icone"><IconeTroca /></span>
                  <span className="extrato-texto">
                    {t('custo.spread')}
                    <small>{t('custo.spreadNota', { pct: porcento(spread, 2) })}</small>
                  </span>
                  <span className="extrato-valor">+ {moeda(resultado.parcelas.spread, casa)}</span>
                </li>
                {(tarifaAtual > 0 || resultado.parcelas.iof > 0) && (
                  <li>
                    <span className="extrato-icone"><IconeBanco /></span>
                    <span className="extrato-texto">
                      {nomeTarifa.charAt(0).toUpperCase() + nomeTarifa.slice(1)}
                      <small>{porcento(tarifaAtual)} · {t(TEXTOS_FORMA[forma].nome).toLowerCase()}</small>
                    </span>
                    <span className="extrato-valor">+ {moeda(resultado.parcelas.iof, casa)}</span>
                  </li>
                )}
              </ul>
            </section>

          </div>
        )}
      </aside>
    </div>
  );
}

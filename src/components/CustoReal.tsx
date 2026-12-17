import { useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { presetsImposto, type CodigoMoeda, type FormaPagamento } from '../lib/config';
import { calcularCustoReal } from '../lib/custoReal';
import { compararFormas } from '../lib/comparar';
import { lerEtiqueta } from '../lib/etiqueta';
import { novoId, type Gasto } from '../lib/viagem';
import type { Tarifas } from '../lib/casa';
import { EVENTO_RESTANTES } from './Assistente';
import { cotacao as fmtCotacao, estiloFaixa, lerNumero, moeda, numeroParaCampo, porcento, zeroCampo } from '../lib/formato';
import { nomeMoeda } from '../lib/moedas';
import { useAmbiente } from './Ambiente';
import { IconeBanco, IconeCamera, IconeCheck, IconeEtiqueta, IconeMala, IconeRecibo, IconeTroca } from './Icones';
import { SeletorMoeda } from './SeletorMoeda';
import { ICONES_FORMA, TEXTOS_FORMA } from './Pagamento';

interface Props {
  /** Moedas estrangeiras com cotação (sem a moeda de casa). */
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

function moedaInicial(disponiveis: string[], casa: string): string {
  const salva = localStorage.getItem(CHAVE_MOEDA);
  if (salva && disponiveis.includes(salva)) return salva;
  const padrao = casa === 'USD' ? 'EUR' : 'USD';
  return disponiveis.includes(padrao) ? padrao : disponiveis[0];
}

// "Quanto isto custa de verdade na minha moeda?": preço da etiqueta + imposto local + spread + IOF/taxa do cartão.
export function CustoReal({ disponiveis, forma, spread, spreads, onForma, onAdicionarGasto, onVerViagem, pagamento }: Props) {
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
  const empate = comparacao ? comparacao[comparacao.length - 1].aMais === 0 : false;
  const mesmaTarifa = comparacao ? comparacao.every((o) => o.tarifa === comparacao[0].tarifa) : false;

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
    <div className="layout-custo">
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
      </section>

      <aside className="area-resultado coluna-resultado" aria-live="polite" aria-label={t('custo.resultado')}>
        <div className={`cartao-saldo${resultado ? '' : ' vazio'}`}>
          <p className="rotulo">{t('custo.voce')}</p>
          {resultado ? (
            <>
              <p className="total">{moeda(resultado.total, casa)}</p>
              <p className="sub">
                {resultado.valorComercial > 0 ? t('custo.acrescimo', { pct: porcento(resultado.acrescimo, 1) }) : t('custo.semCusto')}
              </p>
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
          <>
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

            {comparacao && (
              <section className="vidro bloco comparar" aria-labelledby="titulo-comparar">
                <h3 id="titulo-comparar" className="titulo-bloco">{t('custo.compararTitulo')}</h3>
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
                          {t(TEXTOS_FORMA[o.forma].curto)}
                          <small>{t('custo.taxaBanco', { pct: porcento(mesmaTarifa ? o.spread : o.spread + o.tarifa, 2) })}</small>
                        </span>
                        <span className="comparar-valor">
                          {moeda(o.total, casa)}
                          {empate ? (
                            <small>{t('custo.mesmoValor')}</small>
                          ) : i === 0 ? (
                            <small className="selo">{t('custo.maisBarato')}</small>
                          ) : (
                            <small>+ {moeda(o.aMais, casa)}</small>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
                {mesmaTarifa && comparacao[0].tarifa > 0 && (
                  <p className="nota">{t('custo.mesmaTarifa', { tarifa: nomeTarifa, pct: porcento(comparacao[0].tarifa) })}</p>
                )}
              </section>
            )}

            <div className="vidro bloco">
              <label className="campo">
                <span>{t('custo.compararCasa')}</span>
                <input
                  inputMode="decimal"
                  placeholder={moeda(0, casa)}
                  autoComplete="off"
                  value={casaTexto}
                  onChange={(e) => setCasaTexto(e.target.value)}
                />
              </label>
              {Number.isFinite(precoCasa) && precoCasa > 0 && (
                <p className={`veredito ${resultado.total < precoCasa ? 'bom' : 'ruim'}`}>
                  {resultado.total < precoCasa
                    ? t('custo.foraMaisBarato', { valor: moeda(precoCasa - resultado.total, casa), pct: porcento(1 - resultado.total / precoCasa, 1) })
                    : resultado.total > precoCasa
                      ? t('custo.casaMaisBarato', { valor: moeda(resultado.total - precoCasa, casa) })
                      : t('custo.empate')}
                </p>
              )}
            </div>
          </>
        )}
      </aside>

      <div className="area-pagamento">{pagamento}</div>

      <fieldset className="vidro bloco area-imposto">
        <legend className="titulo-bloco">{t('imposto.titulo')}</legend>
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
        <label className="faixa">
          <span>
            {t('imposto.outro')} <strong>{porcento(imposto, 3)}</strong>
          </span>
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
        {presetAtivo?.nota && <p className="nota">{presetAtivo.nota}</p>}
      </fieldset>
    </div>
  );
}

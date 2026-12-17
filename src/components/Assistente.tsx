import { registrar } from '../lib/metricas';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { consultarRestantes, ErroAssistente, lerConversa, perguntar, salvarConversa, type MensagemAssistente } from '../lib/assistente';
import { construtorDitado, juntarFala, mensagemErroDitado, type Reconhecedor } from '../lib/ditado';
import type { Calculo, Contexto } from '../lib/ferramentas';
import { cotacao as fmtCotacao, localeAtual, moeda, porcento } from '../lib/formato';
import type { Tradutor } from '../lib/i18n';
import { useAmbiente } from './Ambiente';
import { Bandeira } from './Bandeira';
import { TEXTOS_FORMA } from './Pagamento';
import { IconeEnviar, IconeFaisca, IconeMicrofone, IconeNovo, IconeParar, IconeSeta } from './Icones';

/** Outros pedaços do app (a leitura de fotos) avisam quantos usos da IA restam. */
export const EVENTO_RESTANTES = 'escuta:restantes';

/** Arredonda para um número "redondo" de dois algarismos (1.234 → 1.200), bom para exemplos. */
function redondo(valor: number): number {
  if (!(valor > 0)) return 0;
  const passo = 10 ** Math.max(0, Math.floor(Math.log10(valor)) - 1);
  return Math.round(valor / passo) * passo;
}

/** Exemplos de pergunta na moeda de casa da pessoa e no idioma dela. */
function sugestoes(t: Tradutor, idioma: string, casa: string, cotar: (c: string) => number | undefined): string[] {
  const lista: string[] = [];
  const fora = casa === 'USD' ? { codigo: 'EUR', preco: 110, cidade: 'Paris' } : { codigo: 'USD', preco: 120, cidade: 'Miami' };
  const cotacaoFora = cotar(fora.codigo);
  if (cotacaoFora) {
    // Em casa o mesmo tênis costuma custar uns 30% a mais (é a pergunta que a pessoa quer fazer).
    lista.push(
      t('ia.sugestao1', {
        preco: moeda(fora.preco, fora.codigo, 0),
        cidade: fora.cidade,
        casa: moeda(redondo(fora.preco * cotacaoFora * 1.3), casa, 0)
      })
    );
  }
  const dolar = cotar('USD');
  if (dolar) {
    const euros = casa !== 'EUR';
    const nomeMoeda = idioma === 'pt' ? (euros ? 'euros' : 'dólares') : euros ? 'euros' : 'dollars';
    lista.push(t('ia.sugestao2', { valor: moeda(redondo(400 * dolar), casa, 0), moeda: nomeMoeda }));
  }
  if (casa !== 'JPY') lista.push(t('ia.sugestao3'));
  return lista;
}

// Cartão com os números calculados pelo app, para o usuário conferir a resposta da IA.
function CartaoCalculo({ calculo }: { calculo: Calculo }) {
  const { t } = useAmbiente();
  const forma = t(TEXTOS_FORMA[calculo.forma].nome);
  const casa = calculo.casa;
  const nomeTarifa = casa === 'BRL' ? t('tarifa.iof') : t('tarifa.exteriorTitulo');
  if (calculo.tipo === 'quanto_rende') {
    return (
      <div className="cartao-calculo">
        <p className="cc-rotulo">{t('ia.rendem', { valor: moeda(calculo.valorCasa, casa) })}</p>
        <p className="cc-total">{moeda(calculo.valor, calculo.moeda)}</p>
        <p className="cc-detalhe">
          {forma} · spread {porcento(calculo.spread, 2)} · {nomeTarifa} {porcento(calculo.tarifa)} · 1 {calculo.moeda} = {fmtCotacao(calculo.cotacao, casa)}
        </p>
      </div>
    );
  }
  return (
    <div className="cartao-calculo">
      <p className="cc-rotulo">
        <Bandeira codigo={calculo.moeda} tamanho={18} /> {t('ia.custam', { preco: moeda(calculo.preco, calculo.moeda) })}
      </p>
      <p className="cc-total">{moeda(calculo.total, casa)}</p>
      <dl className="cc-parcelas">
        <div><dt>{t('custo.comercial')}</dt><dd>{moeda(calculo.parcelas.base, casa)}</dd></div>
        {calculo.parcelas.impostoLocal > 0 && (
          <div><dt>{t('custo.imposto')} {porcento(calculo.impostoLocal, 3)}</dt><dd>+ {moeda(calculo.parcelas.impostoLocal, casa)}</dd></div>
        )}
        <div><dt>Spread {porcento(calculo.spread, 2)}</dt><dd>+ {moeda(calculo.parcelas.spread, casa)}</dd></div>
        {calculo.tarifa > 0 && (
          <div><dt>{nomeTarifa} {porcento(calculo.tarifa)} · {forma.toLowerCase()}</dt><dd>+ {moeda(calculo.parcelas.iof, casa)}</dd></div>
        )}
      </dl>
      {calculo.precoCasa !== undefined && calculo.diferenca !== undefined && (
        <p className={`veredito ${calculo.diferenca > 0 ? 'bom' : 'ruim'}`}>
          {calculo.diferenca > 0
            ? t('ia.maisBarato', { valor: moeda(calculo.diferenca, casa), casa: moeda(calculo.precoCasa, casa) })
            : calculo.diferenca < 0
              ? t('ia.maisCaro', { valor: moeda(-calculo.diferenca, casa), casa: moeda(calculo.precoCasa, casa) })
              : t('ia.mesmoPreco')}
        </p>
      )}
    </div>
  );
}

// Assistente fixo embaixo da tela, como nos apps de chat: a barra de pergunta fica
// sempre visível e a conversa abre num painel por cima, sem tirar a calculadora da tela.
/** A barra de baixo do celular abre o assistente por este evento. */
export const EVENTO_ABRIR_ASSISTENTE = 'escuta:abrir-assistente';

export function Assistente({ contexto }: { contexto: Contexto }) {
  const { t, idioma, casa, cotar } = useAmbiente();
  const [mensagens, setMensagens] = useState<MensagemAssistente[]>(lerConversa);
  const [restantes, setRestantes] = useState<number | null>(null);
  const [ouvindo, setOuvindo] = useState(false);
  const reconhecedor = useRef<Reconhecedor | null>(null);
  const Ditado = construtorDitado();
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(false);
  const fim = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => salvarConversa(mensagens), [mensagens]);

  useEffect(() => {
    // Abre sem puxar o teclado: assim os exemplos de pergunta ficam à vista.
    const abrir = () => setAberto(true);
    window.addEventListener(EVENTO_ABRIR_ASSISTENTE, abrir);
    return () => window.removeEventListener(EVENTO_ABRIR_ASSISTENTE, abrir);
  }, []);

  // Ao abrir o painel, pergunta ao servidor quantas perguntas ainda cabem nesta hora.
  useEffect(() => {
    if (aberto && restantes === null) void consultarRestantes().then((n) => n !== null && setRestantes(n));
  }, [aberto, restantes]);

  useEffect(() => {
    const aoAvisar = (e: Event) => {
      const n = (e as CustomEvent<number | null>).detail;
      if (typeof n === 'number') setRestantes(n);
    };
    window.addEventListener(EVENTO_RESTANTES, aoAvisar);
    return () => window.removeEventListener(EVENTO_RESTANTES, aoAvisar);
  }, []);

  useEffect(() => () => reconhecedor.current?.stop(), []);

  useEffect(() => {
    if (aberto) fim.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [mensagens, carregando, aberto]);

  useEffect(() => {
    if (!aberto) return;
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') recolher();
    };
    const fora = (e: PointerEvent) => {
      // No desktop o painel não bloqueia a página: clicar fora recolhe.
      if (!raiz.current?.contains(e.target as Node)) setAberto(false);
    };
    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('pointerdown', fora);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('pointerdown', fora);
    };
  }, [aberto]);

  function recolher() {
    setAberto(false);
    entrada.current?.blur();
  }

  async function enviar(pergunta: string) {
    const limpa = pergunta.trim();
    if (!limpa || carregando) return;
    setAberto(true);
    const conversa: MensagemAssistente[] = [...mensagens, { role: 'user', content: limpa }];
    setMensagens(conversa);
    setTexto('');
    setErro('');
    setCarregando(true);
    try {
      const resposta = await perguntar(conversa, contexto, idioma, t('erro.assistente'));
      setMensagens([...conversa, resposta.mensagem]);
      registrar('pergunta');
      if (resposta.restantes !== null) setRestantes(resposta.restantes);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : t('ia.erro'));
      if (falha instanceof ErroAssistente && falha.restantes !== null) setRestantes(falha.restantes);
    } finally {
      setCarregando(false);
    }
  }

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    void enviar(texto);
  }

  function alternarDitado() {
    if (!Ditado) return;
    if (ouvindo) {
      reconhecedor.current?.stop();
      return;
    }
    const rec = new Ditado();
    rec.lang = localeAtual();
    rec.interimResults = true;
    rec.continuous = false;
    const antes = texto.trim();
    rec.onresult = (e) => setTexto([antes, juntarFala(e.results)].filter(Boolean).join(' '));
    rec.onerror = (e) => {
      const chave = mensagemErroDitado(e.error);
      if (chave) setErro(t(chave));
    };
    rec.onend = () => {
      setOuvindo(false);
      reconhecedor.current = null;
      // Volta o foco ao campo: a pessoa confere o que foi entendido e envia.
      entrada.current?.focus();
    };
    reconhecedor.current = rec;
    setErro('');
    setAberto(true);
    setOuvindo(true);
    try {
      rec.start();
    } catch {
      setOuvindo(false);
    }
  }

  function novaConversa() {
    setMensagens([]);
    setErro('');
    entrada.current?.focus();
  }

  return (
    <div className={`dock${aberto ? ' aberto' : ''}`} ref={raiz}>
      {aberto && <div className="dock-fundo" aria-hidden="true" onClick={recolher} />}

      <section id="painel-assistente" className="dock-painel" aria-labelledby="titulo-assistente" hidden={!aberto}>
        <header className="dock-topo">
          <span className="orbe" aria-hidden="true"><IconeFaisca /></span>
          <div className="dock-titulo">
            <h2 id="titulo-assistente">{t('ia.titulo')}</h2>
            <p>
              {restantes === null
                ? t('ia.contas')
                : restantes === 0
                  ? t('ia.limite')
                  : restantes === 1
                    ? t('ia.restante')
                    : t('ia.restantes', { n: restantes })}
            </p>
          </div>
          {mensagens.length > 0 && (
            <button type="button" className="icone-botao" onClick={novaConversa} aria-label={t('ia.nova')} title={t('ia.nova')}>
              <IconeNovo />
            </button>
          )}
          <button type="button" className="icone-botao" onClick={recolher} aria-label={t('ia.recolher')} title={t('ia.recolherCurto')}>
            <IconeSeta />
          </button>
        </header>

        <div className="chat-mensagens" aria-live="polite">
          {mensagens.length === 0 && (
            <div className="sugestoes">
              <p className="nota">{t('ia.exemplo')}</p>
              {sugestoes(t, idioma, casa, cotar).map((s) => (
                <button key={s} type="button" className="sugestao" onClick={() => void enviar(s)}>
                  {s}
                </button>
              ))}
            </div>
          )}

          {mensagens.map((m, i) => (
            <div key={i} className={`balao ${m.role === 'user' ? 'usuario' : 'ia'}`}>
              <p>{m.content}</p>
              {m.calculos?.map((c, j) => <CartaoCalculo key={j} calculo={c} />)}
            </div>
          ))}

          {carregando && (
            <div className="balao ia digitando" role="status" aria-label={t('ia.calculando')}>
              <span /><span /><span />
            </div>
          )}
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div ref={fim} />
        </div>
      </section>

      <form className="dock-barra" onSubmit={aoEnviar}>
        <span className="orbe pequena" aria-hidden="true"><IconeFaisca /></span>
        <label className="sr-only" htmlFor="pergunta">{t('ia.perguntar')}</label>
        <input
          id="pergunta"
          ref={entrada}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onFocus={() => setAberto(true)}
          placeholder={ouvindo ? t('ia.ouvindo') : t('ia.placeholder')}
          maxLength={600}
          autoComplete="off"
          enterKeyHint="send"
          aria-expanded={aberto}
          aria-controls="painel-assistente"
        />
        {Ditado && !texto.trim() ? (
          <button
            type="button"
            className={`enviar microfone${ouvindo ? ' ouvindo' : ''}`}
            onClick={alternarDitado}
            aria-label={ouvindo ? t('ia.parar') : t('ia.falar')}
            aria-pressed={ouvindo}
          >
            {ouvindo ? <IconeParar /> : <IconeMicrofone />}
          </button>
        ) : (
          <button type="submit" className="enviar" disabled={!texto.trim() || carregando || restantes === 0} aria-label={t('ia.enviar')}>
            <IconeEnviar />
          </button>
        )}
      </form>
    </div>
  );
}

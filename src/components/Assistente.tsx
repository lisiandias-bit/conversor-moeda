import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FORMAS_PAGAMENTO } from '../lib/config';
import { perguntar, type MensagemAssistente } from '../lib/assistente';
import type { Calculo, Contexto } from '../lib/ferramentas';
import { cotacao as fmtCotacao, moeda, porcento } from '../lib/formato';
import { Bandeira } from './Bandeira';
import { IconeEnviar, IconeFaisca, IconeNovo, IconeSeta } from './Icones';

const SUGESTOES = [
  'Um tênis custa US$ 120 em Miami. No crédito, sai mais barato que os R$ 850 daqui?',
  'Com R$ 2.000 na conta global, quantos euros eu tenho?',
  'Um ramen de 1.200 ienes no Japão, no crédito: quanto dá em reais?'
];

// Cartão com os números calculados pelo app, para o usuário conferir a resposta da IA.
function CartaoCalculo({ calculo }: { calculo: Calculo }) {
  const forma = FORMAS_PAGAMENTO[calculo.forma].nome;
  if (calculo.tipo === 'quanto_rende') {
    return (
      <div className="cartao-calculo">
        <p className="cc-rotulo">{moeda(calculo.reais, 'BRL')} rendem</p>
        <p className="cc-total">{moeda(calculo.valor, calculo.moeda)}</p>
        <p className="cc-detalhe">
          {forma} · spread {porcento(calculo.spread, 2)} · IOF {porcento(calculo.iof)} · 1 {calculo.moeda} = {fmtCotacao(calculo.cotacao)}
        </p>
      </div>
    );
  }
  return (
    <div className="cartao-calculo">
      <p className="cc-rotulo">
        <Bandeira codigo={calculo.moeda} tamanho={18} /> {moeda(calculo.preco, calculo.moeda)} custam de verdade
      </p>
      <p className="cc-total">{moeda(calculo.total, 'BRL')}</p>
      <dl className="cc-parcelas">
        <div><dt>Câmbio comercial</dt><dd>{moeda(calculo.parcelas.base, 'BRL')}</dd></div>
        {calculo.parcelas.impostoLocal > 0 && (
          <div><dt>Imposto local {porcento(calculo.impostoLocal, 3)}</dt><dd>+ {moeda(calculo.parcelas.impostoLocal, 'BRL')}</dd></div>
        )}
        <div><dt>Spread {porcento(calculo.spread, 2)}</dt><dd>+ {moeda(calculo.parcelas.spread, 'BRL')}</dd></div>
        <div><dt>IOF {porcento(calculo.iof)} · {forma.toLowerCase()}</dt><dd>+ {moeda(calculo.parcelas.iof, 'BRL')}</dd></div>
      </dl>
      {calculo.precoBrasil !== undefined && calculo.diferenca !== undefined && (
        <p className={`veredito ${calculo.diferenca > 0 ? 'bom' : 'ruim'}`}>
          {calculo.diferenca > 0
            ? `${moeda(calculo.diferenca, 'BRL')} mais barato que no Brasil (${moeda(calculo.precoBrasil, 'BRL')})`
            : calculo.diferenca < 0
              ? `${moeda(-calculo.diferenca, 'BRL')} mais caro que no Brasil (${moeda(calculo.precoBrasil, 'BRL')})`
              : 'Mesmo preço do Brasil'}
        </p>
      )}
    </div>
  );
}

// Assistente fixo embaixo da tela, como nos apps de chat: a barra de pergunta fica
// sempre visível e a conversa abre num painel por cima, sem tirar a calculadora da tela.
export function Assistente({ contexto }: { contexto: Contexto }) {
  const [mensagens, setMensagens] = useState<MensagemAssistente[]>([]);
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [aberto, setAberto] = useState(false);
  const fim = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const raiz = useRef<HTMLDivElement>(null);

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
      const resposta = await perguntar(conversa, contexto);
      setMensagens([...conversa, resposta]);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : 'Algo deu errado.');
    } finally {
      setCarregando(false);
    }
  }

  function aoEnviar(evento: FormEvent) {
    evento.preventDefault();
    void enviar(texto);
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
            <h2 id="titulo-assistente">Assistente</h2>
            <p>As contas são feitas pelo app, com a cotação do dia.</p>
          </div>
          {mensagens.length > 0 && (
            <button type="button" className="icone-botao" onClick={novaConversa} aria-label="Nova conversa" title="Nova conversa">
              <IconeNovo />
            </button>
          )}
          <button type="button" className="icone-botao" onClick={recolher} aria-label="Recolher assistente" title="Recolher">
            <IconeSeta />
          </button>
        </header>

        <div className="chat-mensagens" aria-live="polite">
          {mensagens.length === 0 && (
            <div className="sugestoes">
              <p className="nota">Pergunte do seu jeito. Por exemplo:</p>
              {SUGESTOES.map((s) => (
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
            <div className="balao ia digitando" role="status" aria-label="O assistente está calculando">
              <span /><span /><span />
            </div>
          )}
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div ref={fim} />
        </div>
      </section>

      <form className="dock-barra" onSubmit={aoEnviar}>
        <span className="orbe pequena" aria-hidden="true"><IconeFaisca /></span>
        <label className="sr-only" htmlFor="pergunta">Pergunte ao assistente</label>
        <input
          id="pergunta"
          ref={entrada}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          onFocus={() => setAberto(true)}
          placeholder="Pergunte: um casaco de 200 euros no débito…"
          maxLength={600}
          autoComplete="off"
          enterKeyHint="send"
          aria-expanded={aberto}
          aria-controls="painel-assistente"
        />
        <button type="submit" className="enviar" disabled={!texto.trim() || carregando} aria-label="Enviar pergunta">
          <IconeEnviar />
        </button>
      </form>
    </div>
  );
}

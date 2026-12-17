import { useEffect, useRef, useState, type FormEvent } from 'react';
import { FORMAS_PAGAMENTO, MOEDAS } from '../lib/config';
import { perguntar, type MensagemAssistente } from '../lib/assistente';
import type { Calculo, Contexto } from '../lib/ferramentas';
import { moeda, porcento } from '../lib/formato';
import { IconeEnviar, IconeFaisca } from './Icones';

const SUGESTOES = [
  'Um tênis custa US$ 120 em Miami. No crédito, sai mais barato que os R$ 850 daqui?',
  'Com R$ 2.000 na conta global, quantos euros eu tenho?',
  'Jantar de 85 libras em Londres, pagando em espécie: quanto dá em reais?'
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
          {forma} · spread {porcento(calculo.spread, 2)} · IOF {porcento(calculo.iof)} · 1 {calculo.moeda} = {moeda(calculo.cotacao, 'BRL')}
        </p>
      </div>
    );
  }
  return (
    <div className="cartao-calculo">
      <p className="cc-rotulo">
        {MOEDAS[calculo.moeda].bandeira} {moeda(calculo.preco, calculo.moeda)} custam de verdade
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

export function Assistente({ contexto }: { contexto: Contexto }) {
  const [mensagens, setMensagens] = useState<MensagemAssistente[]>([]);
  const [texto, setTexto] = useState('');
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const fim = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fim.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [mensagens, carregando]);

  async function enviar(pergunta: string) {
    const limpa = pergunta.trim();
    if (!limpa || carregando) return;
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

  return (
    <section className="chat vidro" aria-labelledby="titulo-assistente">
      <div className="chat-topo">
        <span className="orbe" aria-hidden="true"><IconeFaisca /></span>
        <div>
          <h2 id="titulo-assistente">Assistente de compras</h2>
          <p className="nota">Pergunte do seu jeito. As contas são feitas pelo app, com a cotação do dia.</p>
        </div>
      </div>

      <div className="chat-mensagens" aria-live="polite">
        {mensagens.length === 0 && (
          <div className="sugestoes">
            <p className="nota">Experimente perguntar:</p>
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
          <div className="balao ia digitando" aria-label="O assistente está calculando">
            <span /><span /><span />
          </div>
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div ref={fim} />
      </div>

      <form className="chat-entrada" onSubmit={aoEnviar}>
        <label className="sr-only" htmlFor="pergunta">Sua pergunta</label>
        <input
          id="pergunta"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Ex.: um casaco de 200 euros no débito…"
          maxLength={600}
          autoComplete="off"
        />
        <button type="submit" className="enviar" disabled={!texto.trim() || carregando} aria-label="Enviar pergunta">
          <IconeEnviar />
        </button>
      </form>
    </section>
  );
}

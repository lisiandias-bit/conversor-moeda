import { useEffect, useState, type ReactNode } from 'react';
import { FORMAS_PAGAMENTO, type CodigoMoeda, type FormaPagamento } from '../lib/config';
import type { Taxas } from '../lib/cotacoes';
import { quantoRende } from '../lib/custoReal';
import { cotacao as fmtCotacao, lerNumero, moeda } from '../lib/formato';
import { nomeMoeda } from '../lib/moedas';
import { Bandeira } from './Bandeira';
import { IconeFechar, IconeMais } from './Icones';
import { SeletorMoeda } from './SeletorMoeda';

interface Props {
  taxas: Taxas;
  disponiveis: CodigoMoeda[];
  forma: FormaPagamento;
  spread: number;
  pagamento: ReactNode;
}

const CHAVE_LISTA = 'cambio:lista';
const LISTA_PADRAO = ['USD', 'EUR', 'GBP', 'ARS'];

function lerLista(disponiveis: string[]): string[] {
  try {
    const salva = JSON.parse(localStorage.getItem(CHAVE_LISTA) ?? 'null');
    if (Array.isArray(salva)) return salva.filter((c) => disponiveis.includes(c));
  } catch {
    /* lista padrão */
  }
  return LISTA_PADRAO.filter((c) => disponiveis.includes(c));
}

// "Com R$ X, quanto eu tenho em cada moeda?": a lista é do usuário (adiciona e remove).
export function MultiMoedas({ taxas, disponiveis, forma, spread, pagamento }: Props) {
  const [texto, setTexto] = useState('1.000');
  const [lista, setLista] = useState(() => lerLista(disponiveis));
  const reais = lerNumero(texto);
  const iof = FORMAS_PAGAMENTO[forma].iof;
  const valido = Number.isFinite(reais);

  useEffect(() => {
    localStorage.setItem(CHAVE_LISTA, JSON.stringify(lista));
  }, [lista]);

  return (
    <div className="layout-custo">
      <section className="vidro bloco area-preco" aria-labelledby="titulo-multi">
        <h2 id="titulo-multi" className="titulo-bloco">Quanto rendem seus reais</h2>
        <div className="campo-valor">
          <span className="campo-valor-fixo">
            <span className="bandeira bandeira-br" aria-hidden="true">R$</span>
            <span className="seletor-codigo">BRL</span>
          </span>
          <label className="campo-valor-entrada">
            <span className="sr-only">Valor em reais</span>
            <input
              inputMode="decimal"
              placeholder="0,00"
              autoComplete="off"
              enterKeyHint="done"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              aria-invalid={texto.trim() !== '' && !valido}
            />
          </label>
        </div>
      </section>

      <aside className="area-resultado coluna-resultado" aria-label="Resultado por moeda">
        <div className="cabecalho-lista">
          <span>Suas moedas</span>
          <span>Com taxas</span>
        </div>
        <ul className="extrato">
          {lista.map((c) => {
            const cotacao = taxas[c];
            if (!cotacao) return null;
            return (
              <li key={c}>
                <Bandeira codigo={c} tamanho={40} />
                <span className="extrato-texto">
                  {nomeMoeda(c)}
                  <small>1 {c} = {fmtCotacao(cotacao)}</small>
                </span>
                <span className="extrato-valor">
                  <strong>{valido ? moeda(quantoRende(reais, cotacao, spread, iof), c) : '—'}</strong>
                  <small>{valido ? moeda(reais / cotacao, c) : '—'} comercial</small>
                </span>
                <button
                  type="button"
                  className="icone-botao remover"
                  aria-label={`Remover ${nomeMoeda(c)}`}
                  onClick={() => setLista((l) => l.filter((x) => x !== c))}
                >
                  <IconeFechar />
                </button>
              </li>
            );
          })}
          <li className="extrato-acao">
            <SeletorMoeda
              disponiveis={disponiveis}
              taxas={taxas}
              ocultar={lista}
              onEscolher={(c) => setLista((l) => [...l, c])}
              classeGatilho="botao-adicionar"
              titulo="Adicionar moeda"
              rotuloGatilho={
                <>
                  <span className="botao-adicionar-icone"><IconeMais /></span>
                  Adicionar moeda
                </>
              }
            />
          </li>
        </ul>
        <p className="nota">“Com taxas” já desconta spread e IOF de {FORMAS_PAGAMENTO[forma].nome.toLowerCase()}.</p>
      </aside>

      <div className="area-pagamento">{pagamento}</div>
    </div>
  );
}

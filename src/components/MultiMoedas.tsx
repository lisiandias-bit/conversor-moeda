import { useEffect, useState, type ReactNode } from 'react';
import type { CodigoMoeda, FormaPagamento } from '../lib/config';
import { quantoRende } from '../lib/custoReal';
import { cotacao as fmtCotacao, lerNumero, moeda, numeroParaCampo, zeroCampo } from '../lib/formato';
import { nomeMoeda } from '../lib/moedas';
import { useAmbiente } from './Ambiente';
import { Bandeira } from './Bandeira';
import { IconeFechar, IconeMais } from './Icones';
import { TEXTOS_FORMA } from './Pagamento';
import { SeletorMoeda } from './SeletorMoeda';

interface Props {
  /** Moedas estrangeiras com cotação (sem a moeda de casa). */
  disponiveis: CodigoMoeda[];
  forma: FormaPagamento;
  spread: number;
  pagamento: ReactNode;
  /** Todas as moedas com cotação, para trocar a moeda de casa direto no campo. */
  todas: CodigoMoeda[];
  onTrocarCasa: (codigo: string) => void;
}

const CHAVE_LISTA = 'cambio:lista';
const LISTA_PADRAO = ['USD', 'EUR', 'GBP', 'JPY', 'BRL'];

function lerLista(disponiveis: string[]): string[] {
  try {
    const salva = JSON.parse(localStorage.getItem(CHAVE_LISTA) ?? 'null');
    if (Array.isArray(salva)) return salva.filter((c) => disponiveis.includes(c));
  } catch {
    /* lista padrão */
  }
  return LISTA_PADRAO.filter((c) => disponiveis.includes(c)).slice(0, 4);
}

// "Com X na minha moeda, quanto eu tenho em cada moeda?": a lista é do usuário (adiciona e remove).
export function MultiMoedas({ disponiveis, forma, spread, pagamento, todas, onTrocarCasa }: Props) {
  const { t, casa, cotar, tarifa, nomeTarifa } = useAmbiente();
  const [texto, setTexto] = useState(() => numeroParaCampo(1000));
  const [lista, setLista] = useState(() => lerLista(disponiveis));
  const valor = lerNumero(texto);
  const tarifaAtual = tarifa(forma);
  const valido = Number.isFinite(valor);

  useEffect(() => {
    localStorage.setItem(CHAVE_LISTA, JSON.stringify(lista));
  }, [lista]);

  return (
    <div className="layout-custo">
      <section className="vidro bloco area-preco" aria-labelledby="titulo-multi">
        <h2 id="titulo-multi" className="titulo-bloco">{t('multi.titulo')}</h2>
        <div className="campo-valor">
          {/* A moeda do valor é a moeda de casa: tocar aqui troca a mesma preferência do topo. */}
          <SeletorMoeda
            disponiveis={todas}
            valor={casa}
            titulo={t('prefs.moedaTitulo')}
            rotuloAcessivel={(nome, codigo) => t('prefs.moedaAria', { nome, codigo })}
            onEscolher={onTrocarCasa}
          />
          <label className="campo-valor-entrada">
            <span className="sr-only">{t('multi.valorEm', { moeda: nomeMoeda(casa) })}</span>
            <input
              inputMode="decimal"
              placeholder={zeroCampo()}
              autoComplete="off"
              enterKeyHint="done"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              aria-invalid={texto.trim() !== '' && !valido}
            />
          </label>
        </div>
      </section>

      <aside className="area-resultado coluna-resultado" aria-label={t('multi.resultado')}>
        <div className="cabecalho-lista">
          <span>{t('multi.suas')}</span>
          <span>{t('multi.comTaxas')}</span>
        </div>
        <ul className="extrato">
          {lista.map((c) => {
            const cotacao = cotar(c);
            if (!cotacao) return null;
            return (
              <li key={c}>
                <Bandeira codigo={c} tamanho={40} />
                <span className="extrato-texto">
                  {nomeMoeda(c)}
                  <small>1 {c} = {fmtCotacao(cotacao, casa)}</small>
                </span>
                <span className="extrato-valor">
                  <strong>{valido ? moeda(quantoRende(valor, cotacao, spread, tarifaAtual), c) : '—'}</strong>
                  <small>{t('multi.comercial', { valor: valido ? moeda(valor / cotacao, c) : '—' })}</small>
                </span>
                <button
                  type="button"
                  className="icone-botao remover"
                  aria-label={t('multi.remover', { moeda: nomeMoeda(c) })}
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
              ocultar={lista}
              onEscolher={(c) => setLista((l) => [...l, c])}
              classeGatilho="botao-adicionar"
              titulo={t('multi.adicionar')}
              rotuloGatilho={
                <>
                  <span className="botao-adicionar-icone"><IconeMais /></span>
                  {t('multi.adicionar')}
                </>
              }
            />
          </li>
        </ul>
        <p className="nota">{t('multi.nota', { tarifa: nomeTarifa, forma: t(TEXTOS_FORMA[forma].nome).toLowerCase() })}</p>
      </aside>

      <div className="area-pagamento">{pagamento}</div>
    </div>
  );
}

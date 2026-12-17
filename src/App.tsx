import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { Assistente } from './components/Assistente';
import { CustoReal } from './components/CustoReal';
import { MultiMoedas } from './components/MultiMoedas';
import { Pagamento } from './components/Pagamento';
import { FORMAS_PAGAMENTO, type FormaPagamento } from './lib/config';
import { carregarCotacoes, type EstadoCotacoes } from './lib/cotacoes';
import { moedaConhecida } from './lib/moedas';
import { Marca } from './components/Marca';
import { Instalar } from './components/Instalar';
import { Viagem } from './components/Viagem';
import { lerGastos, salvarGastos, type Gasto } from './lib/viagem';

type Aba = 'custo' | 'multi' | 'viagem';

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: 'custo', rotulo: 'Uma compra' },
  { id: 'multi', rotulo: 'Várias moedas' },
  { id: 'viagem', rotulo: 'Viagem' }
];
type Spreads = Record<FormaPagamento, number>;

const CHAVE_PREFERENCIAS = 'cambio:preferencias';

const spreadsPadrao = Object.fromEntries(
  Object.entries(FORMAS_PAGAMENTO).map(([chave, perfil]) => [chave, perfil.spreadPadrao])
) as Spreads;

// O spread que o usuário configurou para cada forma de pagamento fica salvo no aparelho.
function lerPreferencias(): { forma: FormaPagamento; spreads: Spreads } {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_PREFERENCIAS) ?? '{}');
    return {
      forma: salvo.forma in FORMAS_PAGAMENTO ? salvo.forma : 'credito',
      spreads: { ...spreadsPadrao, ...salvo.spreads }
    };
  } catch {
    return { forma: 'credito', spreads: spreadsPadrao };
  }
}

const ROTULO_ORIGEM: Record<EstadoCotacoes['origem'], string> = {
  online: 'Cotação do dia',
  cache: 'Offline · última cotação salva',
  demo: 'Cotação de demonstração'
};

export function App() {
  const [aba, setAba] = useState<Aba>('custo');
  const [cotacoes, setCotacoes] = useState<EstadoCotacoes | null>(null);
  const [erro, setErro] = useState('');
  const [prefs, setPrefs] = useState(lerPreferencias);
  const [gastos, setGastos] = useState<Gasto[]>(lerGastos);

  useEffect(() => salvarGastos(gastos), [gastos]);

  useEffect(() => {
    carregarCotacoes()
      .then(setCotacoes)
      .catch((falha: Error) => setErro(falha.message));
  }, []);

  useEffect(() => {
    localStorage.setItem(CHAVE_PREFERENCIAS, JSON.stringify(prefs));
  }, [prefs]);

  // Só moedas que o app conhece e para as quais a API devolveu cotação.
  const disponiveis = useMemo(
    () => (cotacoes ? Object.keys(cotacoes.taxas).filter((c) => moedaConhecida(c) && cotacoes.taxas[c] > 0) : []),
    [cotacoes]
  );

  // Setas trocam de aba, como no padrão de abas do WAI-ARIA.
  function aoTeclarAbas(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = ABAS.findIndex((a) => a.id === aba);
    const proxima = ABAS[(i + (e.key === 'ArrowRight' ? 1 : ABAS.length - 1)) % ABAS.length];
    setAba(proxima.id);
    document.getElementById(`aba-${proxima.id}`)?.focus();
  }

  const spread = prefs.spreads[prefs.forma];
  const pagamento = (
    <Pagamento
      forma={prefs.forma}
      spread={spread}
      onForma={(forma) => setPrefs((p) => ({ ...p, forma }))}
      onSpread={(valor) => setPrefs((p) => ({ ...p, spreads: { ...p.spreads, [p.forma]: valor } }))}
    />
  );

  return (
    <div className="pagina">
      <div className="ambiente" aria-hidden="true" />

      <header className="topo">
        <span className="logo">
          <Marca /> Escuta
        </span>
        {cotacoes && (
          <span className={`status ${cotacoes.origem}`}>
            {ROTULO_ORIGEM[cotacoes.origem]}
            <time dateTime={cotacoes.atualizadoEm}>
              {new Date(cotacoes.atualizadoEm).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </time>
          </span>
        )}
      </header>

      <main>
        <div className="hero">
          <h1>
            Quanto custa{' '}
            {/* A etiqueta dentro da frase: o objeto que a pessoa tem na mão, na altura do texto. */}
            <span className="etiqueta-inline" aria-hidden="true">US$ 120</span>{' '}
            <em>de verdade</em>?
          </h1>
          <p className="subtitulo">
            Câmbio com IOF, spread do banco e imposto local: o valor que vai aparecer na sua fatura.
          </p>
          <Instalar />
        </div>

        <div className="abas" role="tablist" aria-label="Ferramentas" onKeyDown={aoTeclarAbas}>
          {ABAS.map((a) => (
            <button
              key={a.id}
              id={`aba-${a.id}`}
              type="button"
              role="tab"
              aria-selected={aba === a.id}
              aria-controls="painel-ferramenta"
              tabIndex={aba === a.id ? 0 : -1}
              onClick={() => setAba(a.id)}
            >
              {a.rotulo}
              {a.id === 'viagem' && gastos.length > 0 && <span className="contador">{gastos.length}</span>}
            </button>
          ))}
        </div>

        {erro && (
          <p className="erro vidro bloco" role="alert">
            Não foi possível carregar a cotação: {erro}
          </p>
        )}
        {!cotacoes && !erro && (
          // Esqueleto com o mesmo desenho da calculadora, para a página não pular quando a cotação chega.
          <div className="esqueleto" role="status" aria-label="Carregando cotação">
            <span className="esqueleto-bloco alto" />
            <span className="esqueleto-bloco" />
            <span className="esqueleto-bloco medio" />
          </div>
        )}
        {cotacoes && (
          <div id="painel-ferramenta" role="tabpanel" aria-labelledby={`aba-${aba}`}>
            {aba === 'custo' && (
              <CustoReal
                taxas={cotacoes.taxas}
                disponiveis={disponiveis}
                forma={prefs.forma}
                spread={spread}
                spreads={prefs.spreads}
                onForma={(forma) => setPrefs((p) => ({ ...p, forma }))}
                onAdicionarGasto={(g) => setGastos((lista) => [...lista, g])}
                onVerViagem={() => setAba('viagem')}
                pagamento={pagamento}
              />
            )}
            {aba === 'multi' && (
              <MultiMoedas taxas={cotacoes.taxas} disponiveis={disponiveis} forma={prefs.forma} spread={spread} pagamento={pagamento} />
            )}
            {aba === 'viagem' && (
              <Viagem
                gastos={gastos}
                onRemover={(id) => setGastos((lista) => lista.filter((g) => g.id !== id))}
                onDesfazer={(g) => setGastos((lista) => [...lista, g].sort((a, b) => a.data.localeCompare(b.data)))}
                onLimpar={() => setGastos([])}
                onNovaCompra={() => setAba('custo')}
              />
            )}
          </div>
        )}

        <p className="rodape">
          Valores estimados. O IOF segue o Decreto 12.499/2025; confira as taxas do seu banco. Não é recomendação financeira.
        </p>
      </main>

      {cotacoes && <Assistente contexto={{ taxas: cotacoes.taxas, spreads: prefs.spreads }} />}
    </div>
  );
}

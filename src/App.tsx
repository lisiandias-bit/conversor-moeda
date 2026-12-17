import { useEffect, useState } from 'react';
import { CustoReal } from './components/CustoReal';
import { MultiMoedas } from './components/MultiMoedas';
import { Pagamento } from './components/Pagamento';
import { FORMAS_PAGAMENTO, type FormaPagamento } from './lib/config';
import { carregarCotacoes, type EstadoCotacoes } from './lib/cotacoes';

type Aba = 'custo' | 'multi';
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
  online: 'Cotação comercial',
  cache: 'Sem conexão · usando a última cotação salva',
  demo: 'Cotação de demonstração (ambiente local)'
};

export function App() {
  const [aba, setAba] = useState<Aba>('custo');
  const [cotacoes, setCotacoes] = useState<EstadoCotacoes | null>(null);
  const [erro, setErro] = useState('');
  const [prefs, setPrefs] = useState(lerPreferencias);

  useEffect(() => {
    carregarCotacoes()
      .then(setCotacoes)
      .catch((falha: Error) => setErro(falha.message));
  }, []);

  useEffect(() => {
    localStorage.setItem(CHAVE_PREFERENCIAS, JSON.stringify(prefs));
  }, [prefs]);

  const spread = prefs.spreads[prefs.forma];

  return (
    <>
      <header className="topo">
        <span className="marca" aria-hidden="true">⇄</span> Escuta
      </header>
      <main>
        <h1>Quanto custa de verdade?</h1>
        <p className="subtitulo">Câmbio com IOF, spread do banco e imposto local — o valor que vai aparecer na sua fatura.</p>

        {cotacoes && (
          <p className={`status ${cotacoes.origem}`}>
            {ROTULO_ORIGEM[cotacoes.origem]} ·{' '}
            <time dateTime={cotacoes.atualizadoEm}>
              {new Date(cotacoes.atualizadoEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
            </time>
          </p>
        )}
        {erro && (
          <p className="erro" role="alert">
            Não foi possível carregar a cotação: {erro}
          </p>
        )}

        <Pagamento
          forma={prefs.forma}
          spread={spread}
          onForma={(forma) => setPrefs((p) => ({ ...p, forma }))}
          onSpread={(valor) => setPrefs((p) => ({ ...p, spreads: { ...p.spreads, [p.forma]: valor } }))}
        />

        <nav className="abas" aria-label="Ferramentas">
          <button type="button" aria-pressed={aba === 'custo'} onClick={() => setAba('custo')}>
            Custo de uma compra
          </button>
          <button type="button" aria-pressed={aba === 'multi'} onClick={() => setAba('multi')}>
            Várias moedas
          </button>
        </nav>

        {!cotacoes && !erro && <p className="nota">Carregando cotação…</p>}
        {cotacoes && aba === 'custo' && <CustoReal taxas={cotacoes.taxas} forma={prefs.forma} spread={spread} />}
        {cotacoes && aba === 'multi' && <MultiMoedas taxas={cotacoes.taxas} forma={prefs.forma} spread={spread} />}

        <p className="rodape">
          Valores estimados. O IOF segue o Decreto 12.499/2025; confira as taxas do seu banco. Não é recomendação financeira.
        </p>
      </main>
    </>
  );
}

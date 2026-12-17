import { useEffect, useMemo, useState, type KeyboardEvent } from 'react';
import { criarAmbiente, ProvedorAmbiente } from './components/Ambiente';
import { SeletorMoeda } from './components/SeletorMoeda';
import { idiomaInicial, localeDe, moedaCasaInicial, TARIFAS_PADRAO, usaIof, type Idioma, type Tarifas } from './lib/casa';
import { definirLocale } from './lib/formato';
import type { Chave } from './lib/i18n';
import { definirIdiomaMoedas } from './lib/moedas';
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

const ABAS: { id: Aba; rotulo: Chave }[] = [
  { id: 'custo', rotulo: 'abas.custo' },
  { id: 'multi', rotulo: 'abas.multi' },
  { id: 'viagem', rotulo: 'abas.viagem' }
];
type Spreads = Record<FormaPagamento, number>;

const CHAVE_PREFERENCIAS = 'cambio:preferencias';

const spreadsPadrao = Object.fromEntries(
  Object.entries(FORMAS_PAGAMENTO).map(([chave, perfil]) => [chave, perfil.spreadPadrao])
) as Spreads;

interface Preferencias {
  forma: FormaPagamento;
  spreads: Spreads;
  /** Moeda em que os resultados aparecem. */
  casa: string;
  idioma: Idioma;
  /** Taxa do cartão no exterior por forma (quem não tem o real como moeda de casa). */
  tarifas: Tarifas;
}

// As escolhas do usuário ficam salvas no aparelho. No primeiro acesso, idioma e moeda
// de casa vêm do idioma do aparelho ("en-IN" → inglês e rúpia).
function lerPreferencias(): Preferencias {
  const padrao: Preferencias = {
    forma: 'credito',
    spreads: spreadsPadrao,
    casa: moedaCasaInicial(),
    idioma: idiomaInicial(),
    tarifas: TARIFAS_PADRAO
  };
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_PREFERENCIAS) ?? '{}');
    // Quem já usava o app antes da moeda de casa existir usava em reais.
    const antigo = salvo.forma && !salvo.casa;
    return {
      forma: salvo.forma in FORMAS_PAGAMENTO ? salvo.forma : 'credito',
      spreads: { ...spreadsPadrao, ...salvo.spreads },
      casa: typeof salvo.casa === 'string' ? salvo.casa : antigo ? 'BRL' : padrao.casa,
      idioma: salvo.idioma === 'pt' || salvo.idioma === 'en' ? salvo.idioma : antigo ? 'pt' : padrao.idioma,
      tarifas: { ...TARIFAS_PADRAO, ...salvo.tarifas }
    };
  } catch {
    return padrao;
  }
}

const ROTULO_ORIGEM: Record<EstadoCotacoes['origem'], Chave> = {
  online: 'topo.status.online',
  cache: 'topo.status.cache',
  demo: 'topo.status.demo'
};

const IDIOMAS: { id: Idioma; rotulo: string; nome: string }[] = [
  { id: 'pt', rotulo: 'PT', nome: 'Português' },
  { id: 'en', rotulo: 'EN', nome: 'English' }
];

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

  // Idioma dos números e dos nomes de moeda: definido antes de desenhar a tela.
  const locale = localeDe(prefs.idioma);
  definirLocale(locale);
  definirIdiomaMoedas(locale);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = prefs.idioma === 'pt' ? 'Escuta · Câmbio de verdade' : 'Escuta · What it really costs';
  }, [locale, prefs.idioma]);

  // Só moedas que o app conhece e para as quais a API devolveu cotação (o real é a base, vale 1).
  const disponiveis = useMemo(
    () =>
      cotacoes
        ? ['BRL', ...Object.keys(cotacoes.taxas)].filter((c, i, l) => l.indexOf(c) === i && moedaConhecida(c) && (c === 'BRL' || cotacoes.taxas[c] > 0))
        : [],
    [cotacoes]
  );
  // Se a moeda de casa salva não tiver cotação hoje, mostra em reais até ela voltar.
  const casa = !cotacoes || disponiveis.includes(prefs.casa) ? prefs.casa : 'BRL';
  // As moedas "de fora": todas menos a de casa.
  const estrangeiras = useMemo(() => disponiveis.filter((c) => c !== casa), [disponiveis, casa]);

  const ambiente = useMemo(
    () => criarAmbiente(prefs.idioma, casa, cotacoes?.taxas ?? {}, prefs.tarifas),
    [prefs.idioma, casa, cotacoes, prefs.tarifas]
  );
  const { t } = ambiente;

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
      onTarifa={(valor) => setPrefs((p) => ({ ...p, tarifas: { ...p.tarifas, [p.forma]: valor } }))}
    />
  );

  return (
    <ProvedorAmbiente value={ambiente}>
    <div className="pagina">
      <div className="ambiente" aria-hidden="true" />

      <header className="topo">
        <span className="logo">
          <Marca /> Escuta
        </span>
        {cotacoes && (
          <span className={`status ${cotacoes.origem}`}>
            {t(ROTULO_ORIGEM[cotacoes.origem])}
            <time dateTime={cotacoes.atualizadoEm}>
              {new Date(cotacoes.atualizadoEm).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </time>
          </span>
        )}
      </header>

      <main>
        <div className="hero">
          <h1>
            {t('hero.antes')}{' '}
            {/* A etiqueta dentro da frase: o objeto que a pessoa tem na mão, na altura do texto. */}
            <span className="etiqueta-inline" aria-hidden="true">{casa === 'USD' ? '€ 110' : 'US$ 120'}</span>{' '}
            <em>{t('hero.destaque')}</em>
            {prefs.idioma === 'pt' ? '' : ' '}
            {t('hero.depois')}
          </h1>
          <p className="subtitulo">{t('hero.sub', { tarifa: ambiente.nomeTarifa })}</p>
          <div className="preferencias">
            {cotacoes && (
              <div className="preferencia">
                <span className="preferencia-rotulo">{t('prefs.moeda')}</span>
                <SeletorMoeda
                  disponiveis={disponiveis}
                  valor={casa}
                  titulo={t('prefs.moedaTitulo')}
                  onEscolher={(nova) => setPrefs((p) => ({ ...p, casa: nova }))}
                />
              </div>
            )}
            <div className="idiomas" role="radiogroup" aria-label={t('prefs.idioma')}>
              {IDIOMAS.map((i) => (
                <button
                  key={i.id}
                  type="button"
                  role="radio"
                  aria-checked={prefs.idioma === i.id}
                  aria-label={i.nome}
                  lang={i.id}
                  onClick={() => setPrefs((p) => ({ ...p, idioma: i.id }))}
                >
                  {i.rotulo}
                </button>
              ))}
            </div>
          </div>
          <Instalar />
        </div>

        <div className="abas" role="tablist" aria-label={t('abas.rotulo')} onKeyDown={aoTeclarAbas}>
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
              {t(a.rotulo)}
              {a.id === 'viagem' && gastos.length > 0 && <span className="contador">{gastos.length}</span>}
            </button>
          ))}
        </div>

        {erro && (
          <p className="erro vidro bloco" role="alert">
            {t('cotacao.erro', { erro })}
          </p>
        )}
        {!cotacoes && !erro && (
          // Esqueleto com o mesmo desenho da calculadora, para a página não pular quando a cotação chega.
          <div className="esqueleto" role="status" aria-label={t('cotacao.carregando')}>
            <span className="esqueleto-bloco alto" />
            <span className="esqueleto-bloco" />
            <span className="esqueleto-bloco medio" />
          </div>
        )}
        {cotacoes && (
          <div id="painel-ferramenta" role="tabpanel" aria-labelledby={`aba-${aba}`}>
            {aba === 'custo' && (
              <CustoReal
                key={casa}
                disponiveis={estrangeiras}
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
              <MultiMoedas key={casa} disponiveis={estrangeiras} forma={prefs.forma} spread={spread} pagamento={pagamento} />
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

        <p className="rodape">{t(usaIof(casa) ? 'rodape.brl' : 'rodape.outra')}</p>
      </main>

      {cotacoes && <Assistente contexto={{ taxas: cotacoes.taxas, spreads: prefs.spreads, casa, tarifas: prefs.tarifas }} />}
    </div>
    </ProvedorAmbiente>
  );
}

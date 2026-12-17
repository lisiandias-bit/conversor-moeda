import { definirIdiomaDasMetricas, registrar } from './lib/metricas';
import { useEffect, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { criarAmbiente, ProvedorAmbiente } from './components/Ambiente';
import { SeletorMoeda } from './components/SeletorMoeda';
import { localeDe, moedaCasaInicial, TARIFAS_PADRAO, usaIof, type Tarifas } from './lib/casa';
import { idiomaDaPagina, IDIOMAS, URL_IDIOMA } from './lib/idioma';
import { IconeEtiqueta, IconeFaisca, IconeMala, IconeTroca } from './components/Icones';
import { definirLocale } from './lib/formato';
import type { Chave } from './lib/i18n';
import { definirIdiomaMoedas } from './lib/moedas';
import { Assistente, EVENTO_ABRIR_ASSISTENTE } from './components/Assistente';
import { CustoReal } from './components/CustoReal';
import { MultiMoedas } from './components/MultiMoedas';
import { Pagamento } from './components/Pagamento';
import { FORMAS_PAGAMENTO, type FormaPagamento } from './lib/config';
import type { OpcaoComparada } from './lib/comparar';
import { carregarCotacoes, type EstadoCotacoes } from './lib/cotacoes';
import { moedaConhecida } from './lib/moedas';
import { Marca } from './components/Marca';
import { Instalar } from './components/Instalar';
import { Viagem } from './components/Viagem';
import { lerGastos, salvarGastos, type Gasto } from './lib/viagem';

type Aba = 'custo' | 'multi' | 'viagem';

const ABAS: { id: Aba; rotulo: Chave; icone: ReactNode }[] = [
  { id: 'custo', rotulo: 'abas.custo', icone: <IconeEtiqueta /> },
  { id: 'multi', rotulo: 'abas.multi', icone: <IconeTroca /> },
  { id: 'viagem', rotulo: 'abas.viagem', icone: <IconeMala /> }
];

// No celular as abas viram a barra de baixo, como num app: ao trocar, a tela volta ao topo.
const CELULAR = '(max-width: 640px)';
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
  /** Taxa do cartão no exterior por forma (quem não tem o real como moeda de casa). */
  tarifas: Tarifas;
}

// As escolhas do usuário ficam salvas no aparelho. No primeiro acesso, a moeda de casa
// vem do idioma e da região do aparelho ("en-IN" → rúpia), nunca do IP.
// O idioma da tela não fica aqui: vem do endereço (/ em português, /en/ em inglês).
function lerPreferencias(): Preferencias {
  const padrao: Preferencias = {
    forma: 'credito',
    spreads: spreadsPadrao,
    casa: moedaCasaInicial(),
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
}
const ROTULO_CURTO = {
  online: 'topo.curto.online',
  cache: 'topo.curto.cache',
  demo: 'topo.curto.demo'
} as const;

// O idioma é o da página: cada um tem o seu endereço, como o Google recomenda.
const IDIOMA = idiomaDaPagina(location.pathname);

export function App() {
  const [aba, setAba] = useState<Aba>('custo');
  const [cotacoes, setCotacoes] = useState<EstadoCotacoes | null>(null);
  const [erro, setErro] = useState('');
  const [prefs, setPrefs] = useState(lerPreferencias);
  const [gastos, setGastos] = useState<Gasto[]>(lerGastos);

  useEffect(() => salvarGastos(gastos), [gastos]);

  useEffect(() => {
    definirIdiomaDasMetricas(IDIOMA);
    registrar('visita');
  }, []);

  useEffect(() => {
    carregarCotacoes()
      .then(setCotacoes)
      .catch((falha: Error) => setErro(falha.message));
  }, []);

  useEffect(() => {
    localStorage.setItem(CHAVE_PREFERENCIAS, JSON.stringify(prefs));
  }, [prefs]);

  // Idioma dos números e dos nomes de moeda: definido antes de desenhar a tela.
  const locale = localeDe(IDIOMA);
  definirLocale(locale);
  definirIdiomaMoedas(locale);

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
    () => criarAmbiente(IDIOMA, casa, cotacoes?.taxas ?? {}, prefs.tarifas),
    [casa, cotacoes, prefs.tarifas]
  );
  const { t } = ambiente;

  function trocarCasa(nova: string) {
    setPrefs((p) => ({ ...p, casa: nova }));
  }

  function irPara(nova: Aba) {
    setAba(nova);
    if (nova === 'multi') registrar('abaCambio');
    if (nova === 'viagem') registrar('abaViagem');
    if (window.matchMedia(CELULAR).matches) window.scrollTo({ top: 0 });
  }

  // Setas trocam de aba, como no padrão de abas do WAI-ARIA.
  function aoTeclarAbas(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    const i = ABAS.findIndex((a) => a.id === aba);
    const proxima = ABAS[(i + (e.key === 'ArrowRight' ? 1 : ABAS.length - 1)) % ABAS.length];
    irPara(proxima.id);
    document.getElementById(`aba-${proxima.id}`)?.focus();
  }

  const spread = prefs.spreads[prefs.forma];
  const pagamento = (comparacao?: OpcaoComparada[] | null) => (
    <Pagamento
      comparacao={comparacao}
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
        <span className="topo-acoes">
        {cotacoes && (
          <span className={`status ${cotacoes.origem}`}>
            <span className="status-longo">{t(ROTULO_ORIGEM[cotacoes.origem])}</span>
            <span className="status-curto" aria-hidden="true">{t(ROTULO_CURTO[cotacoes.origem])}</span>
            <time dateTime={cotacoes.atualizadoEm}>
              {new Date(cotacoes.atualizadoEm).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}
            </time>
          </span>
        )}
        {/* Sua moeda: uma preferência que vale para o app todo, sempre à vista e fora do caminho da tarefa. */}
        {cotacoes && (
          <SeletorMoeda
            disponiveis={disponiveis}
            valor={casa}
            classeGatilho="seletor-gatilho moeda-topo"
            titulo={t('prefs.moedaTitulo')}
            rotuloAcessivel={(nome, codigo) => t('prefs.moedaAria', { nome, codigo })}
            onEscolher={trocarCasa}
          />
        )}
        <Instalar />
        </span>
      </header>

      <main>
        <div className="hero">
          <h1>
            {t('hero.antes')}{' '}
            {/* A etiqueta dentro da frase: o objeto que a pessoa tem na mão, na altura do texto. */}
            <span className="etiqueta-inline" aria-hidden="true">{casa === 'USD' ? '€ 110' : 'US$ 120'}</span>{' '}
            <em>{t('hero.destaque')}</em>
            {IDIOMA === 'pt' ? '' : ' '}
            {t('hero.depois')}
          </h1>
          <p className="subtitulo">{t('hero.sub', { tarifa: ambiente.nomeTarifa })}</p>
        </div>

        {/* Desktop: abas em pílula acima da ferramenta. Celular: barra fixa embaixo, com o assistente no fim. */}
        <div className="navegacao">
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
                onClick={() => irPara(a.id)}
              >
                <span className="aba-icone" aria-hidden="true">{a.icone}</span>
                <span className="aba-rotulo">{t(a.rotulo)}</span>
                {a.id === 'viagem' && gastos.length > 0 && <span className="contador">{gastos.length}</span>}
              </button>
            ))}
          </div>
          {cotacoes && (
            <button
              type="button"
              className="aba-assistente"
              aria-controls="painel-assistente"
              onClick={() => window.dispatchEvent(new Event(EVENTO_ABRIR_ASSISTENTE))}
            >
              <span className="aba-icone" aria-hidden="true"><IconeFaisca /></span>
              <span className="aba-rotulo">{t('ia.titulo')}</span>
            </button>
          )}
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
                onAdicionarGasto={(g) => setGastos((lista) => [...lista, g])}
                onVerViagem={() => irPara('viagem')}
                pagamento={pagamento}
              />
            )}
            {aba === 'multi' && (
              <MultiMoedas key={casa} disponiveis={estrangeiras} todas={disponiveis} onTrocarCasa={trocarCasa} forma={prefs.forma} spread={spread} pagamento={pagamento()} />
            )}
            {aba === 'viagem' && (
              <Viagem
                gastos={gastos}
                onRemover={(id) => setGastos((lista) => lista.filter((g) => g.id !== id))}
                onDesfazer={(g) => setGastos((lista) => [...lista, g].sort((a, b) => a.data.localeCompare(b.data)))}
                onLimpar={() => setGastos([])}
                onNovaCompra={() => irPara('custo')}
              />
            )}
          </div>
        )}

        <footer className="rodape">
          <p>{t(usaIof(casa) ? 'rodape.brl' : 'rodape.outra')}</p>
          {/* Troca de idioma: links para a outra versão, com o nome de cada língua nela mesma. */}
          <nav className="idiomas" aria-label={t('prefs.idioma')}>
            {IDIOMAS.map((i) => (
              <a
                key={i.id}
                href={URL_IDIOMA[i.id]}
                hrefLang={i.hreflang}
                lang={i.hreflang}
                aria-current={i.id === IDIOMA ? 'page' : undefined}
              >
                {i.nome}
              </a>
            ))}
          </nav>
        </footer>
      </main>

      {cotacoes && <Assistente contexto={{ taxas: cotacoes.taxas, spreads: prefs.spreads, casa, tarifas: prefs.tarifas }} />}
    </div>
    </ProvedorAmbiente>
  );
}

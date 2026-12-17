import { useState } from 'react';
import { localeAtual, moeda } from '../lib/formato';
import { resumir, type Gasto } from '../lib/viagem';
import { useAmbiente } from './Ambiente';
import { Bandeira } from './Bandeira';
import { IconeLixo, IconeMala } from './Icones';
import { Negrito } from './Negrito';
import { ICONES_FORMA, TEXTOS_FORMA } from './Pagamento';

interface Props {
  gastos: Gasto[];
  onRemover: (id: string) => void;
  onDesfazer: (gasto: Gasto) => void;
  onLimpar: () => void;
  onNovaCompra: () => void;
}

const dataCurta = (iso: string) =>
  new Date(iso).toLocaleString(localeAtual(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export function Viagem({ gastos: todos, onRemover, onDesfazer, onLimpar, onNovaCompra }: Props) {
  const { t, casa, nomeTarifa } = useAmbiente();
  const [removido, setRemovido] = useState<Gasto | null>(null);
  const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);
  // O total só soma compras feitas com a mesma moeda de casa: não dá para somar rúpias com reais.
  const gastos = todos.filter((g) => g.casa === casa);
  const outraCasa = todos.length - gastos.length;
  const resumo = resumir(gastos);

  function remover(g: Gasto) {
    onRemover(g.id);
    setRemovido(g); // desfazer em vez de pedir confirmação
  }

  if (gastos.length === 0 && !removido) {
    return (
      <section className="vidro bloco viagem-vazia">
        <span className="viagem-vazia-icone" aria-hidden="true">
          <IconeMala />
        </span>
        <h2>{t('viagem.vazioTitulo')}</h2>
        <p><Negrito texto={t('viagem.vazioTexto')} /></p>
        {outraCasa > 0 && <p>{t('viagem.outraCasa', { n: outraCasa })}</p>}
        <button type="button" className="botao-primario" onClick={onNovaCompra}>
          {t('viagem.calcular')}
        </button>
      </section>
    );
  }

  return (
    <div className="viagem">
      <section className="cartao-saldo" aria-label={t('viagem.total')}>
        <p className="rotulo">
          {t('viagem.total')} · {t(resumo.quantidade === 1 ? 'viagem.compra' : 'viagem.compras', { n: resumo.quantidade })}
        </p>
        <p className="total">{moeda(resumo.total, casa)}</p>
        <p className="sub">{t('viagem.soTaxas', { valor: moeda(resumo.taxas, casa), tarifa: nomeTarifa })}</p>
        {resumo.porMoeda.length > 0 && (
          <ul className="viagem-moedas" aria-label={t('viagem.porMoeda')}>
            {resumo.porMoeda.map((m) => (
              <li key={m.moeda}>
                <Bandeira codigo={m.moeda} tamanho={18} /> {moeda(m.preco, m.moeda)}
              </li>
            ))}
          </ul>
        )}
      </section>

      {removido && (
        <p className="viagem-aviso" role="status">
          {t('viagem.removido')}
          <button
            type="button"
            className="link"
            onClick={() => {
              onDesfazer(removido);
              setRemovido(null);
            }}
          >
            {t('viagem.desfazer')}
          </button>
        </p>
      )}

      {gastos.length > 0 && (
        <section className="vidro bloco">
          <h2 className="viagem-titulo">{t('viagem.lista')}</h2>
          <ul className="extrato viagem-lista">
            {[...gastos].reverse().map((g) => (
              <li key={g.id}>
                <span className="extrato-icone" title={t(TEXTOS_FORMA[g.forma].nome)}>
                  {ICONES_FORMA[g.forma]}
                </span>
                <span className="extrato-texto">
                  {g.descricao ?? t('viagem.semNome', { moeda: g.moeda })}
                  <small>
                    {moeda(g.preco, g.moeda)} · {t(TEXTOS_FORMA[g.forma].curto)} · {dataCurta(g.data)}
                  </small>
                </span>
                <span className="extrato-valor">
                  <strong>{moeda(g.total, casa)}</strong>
                  <small>{t('viagem.taxas', { valor: moeda(g.taxas, casa) })}</small>
                </span>
                <button
                  type="button"
                  className="icone-botao remover"
                  onClick={() => remover(g)}
                  aria-label={t('viagem.remover', { nome: g.descricao ?? moeda(g.preco, g.moeda) })}
                >
                  <IconeLixo />
                </button>
              </li>
            ))}
          </ul>
          <p className="viagem-nota">{t('viagem.nota')}</p>
          {outraCasa > 0 && <p className="viagem-nota">{t('viagem.outraCasa', { n: outraCasa })}</p>}
          {confirmandoLimpar ? (
            <p className="viagem-limpar" role="alert">
              {t('viagem.apagarPergunta', { n: todos.length })}
              <span>
                <button type="button" className="link perigo" onClick={() => { onLimpar(); setConfirmandoLimpar(false); setRemovido(null); }}>
                  {t('viagem.apagar')}
                </button>
                <button type="button" className="link" onClick={() => setConfirmandoLimpar(false)}>
                  {t('viagem.cancelar')}
                </button>
              </span>
            </p>
          ) : (
            <button type="button" className="link viagem-nova" onClick={() => setConfirmandoLimpar(true)}>
              {t('viagem.nova')}
            </button>
          )}
        </section>
      )}
    </div>
  );
}

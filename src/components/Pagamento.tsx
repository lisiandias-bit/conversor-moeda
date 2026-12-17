import type { ReactNode } from 'react';
import { usaIof } from '../lib/casa';
import { FORMAS_PAGAMENTO, type FormaPagamento } from '../lib/config';
import type { OpcaoComparada } from '../lib/comparar';
import { estiloFaixa, moeda, porcento } from '../lib/formato';
import type { Chave } from '../lib/i18n';
import { useAmbiente } from './Ambiente';
import { IconeCartao, IconeCheck, IconeGlobo, IconeNotas } from './Icones';

interface Props {
  forma: FormaPagamento;
  spread: number;
  onForma: (forma: FormaPagamento) => void;
  onSpread: (spread: number) => void;
  /** Taxa do cartão no exterior (só quando a moeda de casa não é o real). */
  onTarifa: (tarifa: number) => void;
  /** Total de cada forma para o preço digitado: as opções viram a comparação. */
  comparacao?: OpcaoComparada[] | null;
}

export const ICONES_FORMA: Record<FormaPagamento, ReactNode> = {
  credito: <IconeCartao />,
  debito: <IconeGlobo />,
  especie: <IconeNotas />
};

/** Chaves de tradução do nome curto, do nome completo e da descrição de cada forma. */
export const TEXTOS_FORMA: Record<FormaPagamento, { curto: Chave; nome: Chave; desc: Chave }> = {
  credito: { curto: 'forma.credito', nome: 'forma.credito.nome', desc: 'forma.credito.desc' },
  debito: { curto: 'forma.debito', nome: 'forma.debito.nome', desc: 'forma.debito.desc' },
  especie: { curto: 'forma.especie', nome: 'forma.especie.nome', desc: 'forma.especie.desc' }
};

// Escolha da forma de pagamento e das taxas do banco: o spread e, fora do Brasil,
// a taxa do cartão no exterior (no Brasil ela é o IOF, fixado em lei).
export function Pagamento({ forma, spread, onForma, onSpread, onTarifa, comparacao }: Props) {
  const { t, casa, tarifa, nomeTarifa } = useAmbiente();
  const formas = Object.keys(FORMAS_PAGAMENTO) as FormaPagamento[];
  // A mais barata sempre fica em primeiro na comparação; empate quando a mais cara custa o mesmo.
  const maisBarata = comparacao?.[0];
  const empate = comparacao ? comparacao[comparacao.length - 1].aMais === 0 : false;
  const mesmaTarifa = comparacao ? comparacao.every((o) => o.tarifa === comparacao[0].tarifa) : false;
  const tarifaAtual = tarifa(forma);
  const ajustaTarifa = !usaIof(casa);
  const rotuloTarifa = ajustaTarifa ? t('tarifa.exteriorTitulo') : t('tarifa.iof');
  return (
    <fieldset className="vidro bloco">
      <legend className="titulo-bloco">{t('pagamento.titulo')}</legend>
      {comparacao ? (
        // Com preço digitado, cada opção já mostra quanto sai: escolher e comparar viram uma coisa só.
        // A ordem não muda enquanto a pessoa digita; o selo mostra a mais barata.
        <div className="comparar-lista" role="radiogroup" aria-label={t('pagamento.grupo')}>
          {formas.map((chave) => {
            const o = comparacao.find((x) => x.forma === chave)!;
            return (
              <button
                key={chave}
                type="button"
                role="radio"
                aria-checked={forma === chave}
                className="comparar-opcao"
                onClick={() => onForma(chave)}
              >
                <span className="tile-icone">{ICONES_FORMA[chave]}</span>
                <span className="comparar-nome">
                  {t(TEXTOS_FORMA[chave].curto)}
                  <small>{t('custo.taxaBanco', { pct: porcento(mesmaTarifa ? o.spread : o.spread + o.tarifa, 2) })}</small>
                </span>
                <span className="comparar-valor">
                  {moeda(o.total, casa)}
                  {empate ? (
                    <small>{t('custo.mesmoValor')}</small>
                  ) : o.forma === maisBarata?.forma ? (
                    <small className="selo">{t('custo.maisBarato')}</small>
                  ) : (
                    <small>+ {moeda(o.aMais, casa)}</small>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="tiles" role="radiogroup" aria-label={t('pagamento.grupo')}>
          {formas.map((chave) => (
            <button
              key={chave}
              type="button"
              role="radio"
              aria-checked={forma === chave}
              className="tile"
              onClick={() => onForma(chave)}
            >
              <span className="tile-icone">{ICONES_FORMA[chave]}</span>
              <span>{t(TEXTOS_FORMA[chave].curto)}</span>
              <span className="tile-check" aria-hidden="true"><IconeCheck /></span>
            </button>
          ))}
        </div>
      )}
      {mesmaTarifa && comparacao && comparacao[0].tarifa > 0 && (
        <p className="nota">{t('custo.mesmaTarifa', { tarifa: nomeTarifa, pct: porcento(comparacao[0].tarifa) })}</p>
      )}
      <p className="nota">
        {t(TEXTOS_FORMA[forma].desc)} · {rotuloTarifa} {porcento(tarifaAtual)}
      </p>

      {/* As taxas são ajuste fino: ficam recolhidas, com o valor atual visível. */}
      <details className="ajuste">
        <summary>
          <span>{t('pagamento.ajustar')}</span>
          <span className="ajuste-valor">
            spread {porcento(spread, 2)}
            {ajustaTarifa ? ` · ${porcento(tarifaAtual, 2)}` : ''}
          </span>
        </summary>
        <label className="faixa">
          <span>
            {t('pagamento.spread')} <strong>{porcento(spread, 2)}</strong>
          </span>
          <input
            type="range"
            min={0}
            max={0.08}
            step={0.0025}
            value={spread}
            onChange={(e) => onSpread(Number(e.target.value))}
            aria-valuetext={porcento(spread, 2)}
            style={estiloFaixa(spread, 0.08)}
          />
        </label>
        <p className="nota">{t('pagamento.spreadNota')}</p>
        {ajustaTarifa && (
          <>
            <label className="faixa">
              <span>
                {rotuloTarifa} <strong>{porcento(tarifaAtual, 2)}</strong>
              </span>
              <input
                type="range"
                min={0}
                max={0.05}
                step={0.0025}
                value={tarifaAtual}
                onChange={(e) => onTarifa(Number(e.target.value))}
                aria-valuetext={porcento(tarifaAtual, 2)}
                style={estiloFaixa(tarifaAtual, 0.05)}
              />
            </label>
            <p className="nota">{t('pagamento.tarifaNota')}</p>
          </>
        )}
      </details>
    </fieldset>
  );
}

import { useState } from 'react';
import { FORMAS_PAGAMENTO } from '../lib/config';
import { moeda } from '../lib/formato';
import { resumir, type Gasto } from '../lib/viagem';
import { Bandeira } from './Bandeira';
import { IconeLixo, IconeMala } from './Icones';
import { ICONES_FORMA, NOME_CURTO } from './Pagamento';

interface Props {
  gastos: Gasto[];
  onRemover: (id: string) => void;
  onDesfazer: (gasto: Gasto) => void;
  onLimpar: () => void;
  onNovaCompra: () => void;
}

const dataCurta = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

export function Viagem({ gastos, onRemover, onDesfazer, onLimpar, onNovaCompra }: Props) {
  const [removido, setRemovido] = useState<Gasto | null>(null);
  const [confirmandoLimpar, setConfirmandoLimpar] = useState(false);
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
        <h2>Nenhum gasto guardado ainda</h2>
        <p>
          Na aba "Uma compra", calcule o preço e toque em <strong>Guardar na viagem</strong>. Aqui você vê quanto já
          gastou em reais e quanto disso foi só de IOF e spread.
        </p>
        <button type="button" className="botao-primario" onClick={onNovaCompra}>
          Calcular uma compra
        </button>
      </section>
    );
  }

  return (
    <div className="viagem">
      <section className="cartao-saldo" aria-label="Total da viagem">
        <p className="rotulo">
          Total da viagem · {resumo.quantidade} {resumo.quantidade === 1 ? 'compra' : 'compras'}
        </p>
        <p className="total">{moeda(resumo.total, 'BRL')}</p>
        <p className="sub">{moeda(resumo.taxas, 'BRL')} foram só IOF e spread</p>
        {resumo.porMoeda.length > 0 && (
          <ul className="viagem-moedas" aria-label="Gasto em cada moeda">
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
          Gasto removido.
          <button
            type="button"
            className="link"
            onClick={() => {
              onDesfazer(removido);
              setRemovido(null);
            }}
          >
            Desfazer
          </button>
        </p>
      )}

      {gastos.length > 0 && (
        <section className="vidro bloco">
          <h2 className="viagem-titulo">Compras</h2>
          <ul className="extrato viagem-lista">
            {[...gastos].reverse().map((g) => (
              <li key={g.id}>
                <span className="extrato-icone" title={FORMAS_PAGAMENTO[g.forma].nome}>
                  {ICONES_FORMA[g.forma]}
                </span>
                <span className="extrato-texto">
                  {g.descricao ?? `Compra em ${g.moeda}`}
                  <small>
                    {moeda(g.preco, g.moeda)} · {NOME_CURTO[g.forma]} · {dataCurta(g.data)}
                  </small>
                </span>
                <span className="extrato-valor">
                  <strong>{moeda(g.total, 'BRL')}</strong>
                  <small>+{moeda(g.taxas, 'BRL')} taxas</small>
                </span>
                <button
                  type="button"
                  className="icone-botao remover"
                  onClick={() => remover(g)}
                  aria-label={`Remover ${g.descricao ?? `compra de ${moeda(g.preco, g.moeda)}`}`}
                >
                  <IconeLixo />
                </button>
              </li>
            ))}
          </ul>
          <p className="viagem-nota">Os valores em reais ficam com a cotação do momento em que você guardou.</p>
          {confirmandoLimpar ? (
            <p className="viagem-limpar" role="alert">
              Apagar as {gastos.length} compras desta viagem? Não dá para desfazer.
              <span>
                <button type="button" className="link perigo" onClick={() => { onLimpar(); setConfirmandoLimpar(false); setRemovido(null); }}>
                  Apagar tudo
                </button>
                <button type="button" className="link" onClick={() => setConfirmandoLimpar(false)}>
                  Cancelar
                </button>
              </span>
            </p>
          ) : (
            <button type="button" className="link viagem-nova" onClick={() => setConfirmandoLimpar(true)}>
              Começar uma nova viagem
            </button>
          )}
        </section>
      )}
    </div>
  );
}

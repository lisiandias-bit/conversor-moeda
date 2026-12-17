import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { buscarMoedas, nomeMoeda, ordenarPorNome, POPULARES } from '../lib/moedas';
import { lerRecentes, registrarRecente } from '../lib/recentes';
import { cotacao } from '../lib/formato';
import { useAmbiente } from './Ambiente';
import { Bandeira } from './Bandeira';
import { IconeBusca, IconeCheck, IconeFechar, IconeSeta } from './Icones';

interface Props {
  /** Códigos com cotação disponível. */
  disponiveis: string[];
  /** Moeda selecionada (modo "trocar"). Sem valor, o gatilho é o `rotuloGatilho`. */
  valor?: string;
  onEscolher: (codigo: string) => void;
  /** Moedas que não devem aparecer (ex.: já adicionadas à lista). */
  ocultar?: string[];
  /** Conteúdo do botão quando não há `valor` (ex.: "+ Adicionar moeda"). */
  rotuloGatilho?: ReactNode;
  classeGatilho?: string;
  titulo?: string;
  /** Rótulo para leitores de tela; recebe {nome} e {codigo}. Padrão: "Moeda: … Trocar moeda". */
  rotuloAcessivel?: (nome: string, codigo: string) => string;
}

interface Grupo {
  id: string;
  rotulo: string;
  codigos: string[];
}

// Seletor de moeda com busca por código, nome ou país, sem diferenciar acentos.
// Padrão WAI-ARIA "combobox com listbox": setas navegam, Enter escolhe, Esc fecha.
// No desktop abre como popover; no celular, como painel que sobe de baixo (CSS).
export function SeletorMoeda({
  disponiveis,
  valor,
  onEscolher,
  ocultar = [],
  rotuloGatilho,
  classeGatilho = 'seletor-gatilho',
  titulo,
  rotuloAcessivel
}: Props) {
  const { t, casa, cotar } = useAmbiente();
  const id = useId();
  const [aberto, setAberto] = useState(false);
  const [termo, setTermo] = useState('');
  const [ativo, setAtivo] = useState(0);
  const raiz = useRef<HTMLDivElement>(null);
  const busca = useRef<HTMLInputElement>(null);
  const gatilho = useRef<HTMLButtonElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  // No celular o painel sobe de baixo da tela. Ele vai para o <body> porque o vidro
  // (backdrop-filter) dos cartões prenderia um "position: fixed" dentro do cartão.
  const celular = useMidia('(max-width: 640px)');

  const visiveis = useMemo(() => disponiveis.filter((c) => !ocultar.includes(c)), [disponiveis, ocultar]);

  const grupos = useMemo<Grupo[]>(() => {
    if (termo.trim()) return [{ id: 'resultados', rotulo: t('seletor.resultados'), codigos: buscarMoedas(termo, visiveis) }];
    const recentes = aberto ? lerRecentes().filter((c) => visiveis.includes(c)) : [];
    const populares = POPULARES.filter((c) => visiveis.includes(c) && !recentes.includes(c));
    return [
      { id: 'recentes', rotulo: t('seletor.recentes'), codigos: recentes },
      { id: 'populares', rotulo: t('seletor.populares'), codigos: populares },
      { id: 'todas', rotulo: t('seletor.todas', { n: visiveis.length }), codigos: ordenarPorNome(visiveis) }
    ].filter((g) => g.codigos.length > 0);
  }, [termo, visiveis, aberto, t]);

  // Lista achatada para a navegação por setas; cada opção tem um id único por grupo.
  const opcoes = useMemo(
    () => grupos.flatMap((g) => g.codigos.map((codigo) => ({ codigo, idOpcao: `${id}-${g.id}-${codigo}` }))),
    [grupos, id]
  );

  useEffect(() => setAtivo(0), [termo]);

  useEffect(() => {
    if (!aberto) return;
    busca.current?.focus();
    const fora = (e: PointerEvent) => {
      const alvo = e.target as Node;
      if (!raiz.current?.contains(alvo) && !painel.current?.contains(alvo)) fechar(false);
    };
    document.addEventListener('pointerdown', fora);
    return () => document.removeEventListener('pointerdown', fora);
  }, [aberto]);

  useEffect(() => {
    const opcao = opcoes[ativo];
    if (opcao) document.getElementById(opcao.idOpcao)?.scrollIntoView({ block: 'nearest' });
  }, [ativo, opcoes]);

  function fechar(devolverFoco = true) {
    setAberto(false);
    setTermo('');
    if (devolverFoco) gatilho.current?.focus();
  }

  function escolher(codigo: string) {
    registrarRecente(codigo);
    onEscolher(codigo);
    fechar();
  }

  function aoTeclar(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setAtivo((i) => Math.min(i + 1, opcoes.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setAtivo((i) => Math.max(i - 1, 0));
    } else if (e.key === 'Home' && !termo) {
      setAtivo(0);
    } else if (e.key === 'End' && !termo) {
      setAtivo(opcoes.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const opcao = opcoes[ativo];
      if (opcao) escolher(opcao.codigo);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      fechar();
    }
  }

  let indice = -1;
  const idLista = `${id}-lista`;

  const conteudo = (
    <>
          <div className="seletor-fundo" aria-hidden="true" onClick={() => fechar()} />
          <div className="seletor-painel" ref={painel} role="dialog" aria-modal="false" aria-label={titulo ?? t('seletor.titulo')}>
            <div className="seletor-alca" aria-hidden="true" />
            <div className="seletor-busca">
              <IconeBusca />
              <input
                ref={busca}
                role="combobox"
                aria-expanded="true"
                aria-controls={idLista}
                aria-autocomplete="list"
                aria-activedescendant={opcoes[ativo]?.idOpcao}
                aria-label={t('seletor.buscarRotulo')}
                placeholder={t('seletor.buscar')}
                autoComplete="off"
                spellCheck={false}
                value={termo}
                onChange={(e) => setTermo(e.target.value)}
                onKeyDown={aoTeclar}
              />
              <button type="button" className="icone-botao" aria-label={t('seletor.fechar')} onClick={() => fechar()}>
                <IconeFechar />
              </button>
            </div>

            <div className="seletor-lista" id={idLista} role="listbox" aria-label={t('seletor.lista')} ref={lista}>
              {opcoes.length === 0 && (
                <p className="seletor-vazio">{t('seletor.nada', { termo })}</p>
              )}
              {grupos.map((g) => (
                <div key={g.id} role="group" aria-labelledby={`${id}-${g.id}-rotulo`}>
                  <p className="seletor-grupo" id={`${id}-${g.id}-rotulo`} role="presentation">
                    {g.rotulo}
                  </p>
                  {g.codigos.map((codigo) => {
                    indice += 1;
                    const i = indice;
                    const taxa = codigo === casa ? undefined : cotar(codigo);
                    return (
                      <div
                        key={codigo}
                        id={`${id}-${g.id}-${codigo}`}
                        role="option"
                        aria-selected={codigo === valor}
                        className={`seletor-opcao${i === ativo ? ' ativo' : ''}`}
                        onPointerMove={() => setAtivo(i)}
                        onClick={() => escolher(codigo)}
                      >
                        <Bandeira codigo={codigo} tamanho={28} />
                        <span className="seletor-nome">
                          {nomeMoeda(codigo)}
                          <small>{codigo}</small>
                        </span>
                        {taxa ? <span className="seletor-taxa">{cotacao(taxa, casa)}</span> : null}
                        {codigo === valor && <span className="seletor-check"><IconeCheck /></span>}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </>
  );

  return (
    <div className="seletor" ref={raiz}>
      <button
        ref={gatilho}
        type="button"
        className={classeGatilho}
        aria-haspopup="dialog"
        aria-expanded={aberto}
        aria-label={
          valor
            ? rotuloAcessivel
              ? rotuloAcessivel(nomeMoeda(valor), valor)
              : t('seletor.trocar', { nome: nomeMoeda(valor), codigo: valor })
            : undefined
        }
        onClick={() => (aberto ? fechar() : setAberto(true))}
      >
        {valor ? (
          <>
            <Bandeira codigo={valor} />
            <span className="seletor-codigo">{valor}</span>
            <IconeSeta />
          </>
        ) : (
          rotuloGatilho
        )}
      </button>

      {aberto && (celular ? createPortal(<div className="seletor-camada">{conteudo}</div>, document.body) : conteudo)}
    </div>
  );
}

function useMidia(consulta: string): boolean {
  const [combina, setCombina] = useState(() => window.matchMedia(consulta).matches);
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const mudou = () => setCombina(m.matches);
    m.addEventListener('change', mudou);
    return () => m.removeEventListener('change', mudou);
  }, [consulta]);
  return combina;
}

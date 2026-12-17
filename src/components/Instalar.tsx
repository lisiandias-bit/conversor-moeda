import { useEffect, useRef, useState } from 'react';
import { IconeAdicionar, IconeCompartilhar, IconeFechar, IconeInstalar } from './Icones';

// Evento do Chrome/Android que permite abrir o "Instalar app" nativo.
interface EventoInstalacao extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type Plataforma = 'ios-safari' | 'ios-outro' | 'android' | null;

function jaInstalado(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  );
}

function detectarIos(): Plataforma {
  const ua = navigator.userAgent;
  // iPadOS se apresenta como Mac, mas tem toque.
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (!ios) return null;
  // Navegadores dentro de outros apps (Instagram, Facebook, Gmail…) não têm "Adicionar à Tela de Início".
  const safari = /Safari\//.test(ua) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA|Instagram|FBAN|FBAV|Line\//.test(ua);
  return safari ? 'ios-safari' : 'ios-outro';
}

// Botão "Instalar o app": no Android abre o instalador nativo; no iPhone, que não tem
// botão de instalar, mostra o passo a passo pelo menu Compartilhar do Safari.
export function Instalar() {
  const [plataforma, setPlataforma] = useState<Plataforma>(() => (jaInstalado() ? null : detectarIos()));
  const [evento, setEvento] = useState<EventoInstalacao | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (jaInstalado()) return;
    const aoPoderInstalar = (e: Event) => {
      e.preventDefault();
      setEvento(e as EventoInstalacao);
      setPlataforma('android');
    };
    const aoInstalar = () => {
      setEvento(null);
      setPlataforma(null);
    };
    window.addEventListener('beforeinstallprompt', aoPoderInstalar);
    window.addEventListener('appinstalled', aoInstalar);
    return () => {
      window.removeEventListener('beforeinstallprompt', aoPoderInstalar);
      window.removeEventListener('appinstalled', aoInstalar);
    };
  }, []);

  if (!plataforma) return null;

  async function instalar() {
    if (plataforma === 'android' && evento) {
      await evento.prompt();
      const { outcome } = await evento.userChoice;
      if (outcome === 'accepted') setPlataforma(null);
      setEvento(null);
      return;
    }
    dialogo.current?.showModal();
  }

  return (
    <>
      <button type="button" className="botao-instalar" onClick={() => void instalar()}>
        <IconeInstalar /> Instalar o app
      </button>

      <dialog
        ref={dialogo}
        className="folha"
        aria-labelledby="titulo-instalar"
        onClick={(e) => {
          // Tocar fora do conteúdo (no fundo escuro) fecha.
          if (e.target === dialogo.current) dialogo.current.close();
        }}
      >
        <div className="folha-conteudo">
          <span className="seletor-alca" aria-hidden="true" />
          <header className="folha-topo">
            <h2 id="titulo-instalar">Instalar no iPhone</h2>
            <button type="button" className="icone-botao" onClick={() => dialogo.current?.close()} aria-label="Fechar">
              <IconeFechar />
            </button>
          </header>

          {plataforma === 'ios-outro' ? (
            <p className="folha-aviso">
              Este navegador não deixa instalar. Copie o endereço <strong>{location.host}</strong> e abra no{' '}
              <strong>Safari</strong>. Depois siga os passos abaixo.
            </p>
          ) : null}

          <ol className="passos">
            <li>
              <span className="passo-icone"><IconeCompartilhar /></span>
              <span>
                Toque em <strong>Compartilhar</strong>, o quadrado com a seta para cima, na barra do Safari.
              </span>
            </li>
            <li>
              <span className="passo-icone"><IconeAdicionar /></span>
              <span>
                Role a lista e toque em <strong>Adicionar à Tela de Início</strong>.
              </span>
            </li>
            <li>
              <span className="passo-icone passo-marca" aria-hidden="true" />
              <span>
                Toque em <strong>Adicionar</strong>. O ícone do Escuta aparece na tela e abre mesmo sem internet.
              </span>
            </li>
          </ol>

          <button type="button" className="botao-primario" onClick={() => dialogo.current?.close()}>
            Entendi
          </button>
        </div>
      </dialog>
    </>
  );
}

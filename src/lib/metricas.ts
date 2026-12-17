// Envia eventos de uso anônimos (ver src/lib/eventos.ts) sem atrapalhar o app:
// - nada de cookie, identificador, valor digitado ou moeda; só o nome do evento e o idioma;
// - cada evento conta no máximo uma vez por abertura do app (exceto perguntas e fotos);
// - respeita o "não rastrear" do navegador (Global Privacy Control e Do Not Track);
// - em localhost não envia nada.

import type { Evento } from './eventos';
import type { Idioma } from './casa';

const REPETIVEIS: Evento[] = ['pergunta', 'foto', 'adicionarViagem', 'instalar'];
const enviados = new Set<Evento>();
let idiomaAtual: Idioma = 'pt';

export function definirIdiomaDasMetricas(idioma: Idioma): void {
  idiomaAtual = idioma;
}

function naoRastrear(): boolean {
  const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
  return nav.globalPrivacyControl === true || nav.doNotTrack === '1';
}

export function registrar(evento: Evento): void {
  try {
    if (!REPETIVEIS.includes(evento)) {
      if (enviados.has(evento)) return;
      enviados.add(evento);
    }
    if (naoRastrear() || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
    const corpo = JSON.stringify({ evento, idioma: idiomaAtual });
    if (!navigator.sendBeacon?.('/api/evento', corpo)) {
      void fetch('/api/evento', { method: 'POST', body: corpo, keepalive: true }).catch(() => {});
    }
  } catch {
    // Medição nunca pode quebrar o app.
  }
}

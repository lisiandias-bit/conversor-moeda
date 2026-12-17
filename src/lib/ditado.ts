// Ditado por voz com o reconhecimento de fala do próprio navegador (sem custo e sem servidor).
// Chrome/Android e Safari/iPhone têm; Firefox não, e aí o botão de microfone nem aparece.

interface ResultadoFala {
  isFinal: boolean;
  0: { transcript: string };
}

export interface Reconhecedor {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start(): void;
  stop(): void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<ResultadoFala> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
}

type Construtor = new () => Reconhecedor;

export function construtorDitado(): Construtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as { SpeechRecognition?: Construtor; webkitSpeechRecognition?: Construtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Junta os pedaços reconhecidos numa frase só. */
export function juntarFala(results: ArrayLike<ResultadoFala>): string {
  let texto = '';
  for (let i = 0; i < results.length; i++) texto += results[i][0].transcript;
  return texto.replace(/\s+/g, ' ').trim();
}

export function mensagemErroDitado(codigo: string): string | null {
  if (codigo === 'not-allowed' || codigo === 'service-not-allowed') {
    return 'Sem permissão para o microfone. Libere nos ajustes do navegador, ou digite a pergunta.';
  }
  if (codigo === 'no-speech' || codigo === 'aborted') return null;
  if (codigo === 'network') return 'O ditado precisa de internet. Digite a pergunta.';
  return 'Não consegui ouvir. Tente de novo ou digite a pergunta.';
}

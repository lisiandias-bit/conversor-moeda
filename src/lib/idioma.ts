// Idioma da tela, do jeito que o Google recomenda para sites em mais de um idioma:
// - cada idioma tem o seu endereço (/ em português, /en/ em inglês), ligados por hreflang;
// - ninguém é redirecionado sozinho, nem pelo IP nem pelo idioma do navegador;
// - a troca fica no rodapé, como link, com o nome de cada língua nela mesma.
// Quando o navegador pede outro idioma, o app só sugere a outra versão numa faixa discreta.

import type { Idioma } from './casa';

export const URL_IDIOMA: Record<Idioma, string> = { pt: '/', en: '/en/' };

export const IDIOMAS: { id: Idioma; nome: string; hreflang: string }[] = [
  { id: 'pt', nome: 'Português', hreflang: 'pt-BR' },
  { id: 'en', nome: 'English', hreflang: 'en' }
];

export function idiomaDaPagina(caminho: string): Idioma {
  return /^\/en(\/|$)/.test(caminho) ? 'en' : 'pt';
}

const CHAVE_ESCOLHA = 'cambio:idioma-escolhido';

/** Quem escolheu um idioma (pelo rodapé ou pela faixa) não vê mais a sugestão. */
export function lembrarEscolhaIdioma(): void {
  try {
    localStorage.setItem(CHAVE_ESCOLHA, '1');
  } catch {
    /* sem armazenamento, a faixa só volta a aparecer */
  }
}

export function jaEscolheuIdioma(): boolean {
  try {
    return localStorage.getItem(CHAVE_ESCOLHA) === '1';
  } catch {
    return false;
  }
}

/**
 * Idioma a sugerir na faixa, ou null. Vale o primeiro idioma do navegador que o app tem;
 * se o navegador não pede nenhum dos dois, quem está em português recebe a sugestão do
 * inglês, que é a versão para "todos os outros" (x-default).
 */
export function idiomaSugerido(atual: Idioma, preferidos: readonly string[], jaEscolheu: boolean): Idioma | null {
  if (jaEscolheu) return null;
  for (const l of preferidos) {
    const base = l.toLowerCase().split('-')[0];
    if (base === 'pt' || base === 'en') return base === atual ? null : base;
  }
  return atual === 'pt' && preferidos.length > 0 ? 'en' : null;
}

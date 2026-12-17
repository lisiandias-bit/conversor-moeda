// Idioma da tela, do jeito que o Google recomenda para sites em mais de um idioma:
// - cada idioma tem o seu endereço (/ em português, /en/ em inglês), ligados por hreflang;
// - ninguém é redirecionado sozinho, nem pelo IP nem pelo idioma do navegador;
// - a troca fica no rodapé, como link, com o nome de cada língua nela mesma.

import type { Idioma } from './casa';

export const URL_IDIOMA: Record<Idioma, string> = { pt: '/', en: '/en/' };

export const IDIOMAS: { id: Idioma; nome: string; hreflang: string }[] = [
  { id: 'pt', nome: 'Português', hreflang: 'pt-BR' },
  { id: 'en', nome: 'English', hreflang: 'en' }
];

export function idiomaDaPagina(caminho: string): Idioma {
  return /^\/en(\/|$)/.test(caminho) ? 'en' : 'pt';
}

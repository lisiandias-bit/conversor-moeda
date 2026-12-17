import { describe, expect, it } from 'vitest';
import { idiomaDaPagina } from './idioma';

describe('idioma da página', () => {
  it('vem do endereço', () => {
    expect(idiomaDaPagina('/')).toBe('pt');
    expect(idiomaDaPagina('/en/')).toBe('en');
    expect(idiomaDaPagina('/en')).toBe('en');
    expect(idiomaDaPagina('/entrar')).toBe('pt');
  });
});

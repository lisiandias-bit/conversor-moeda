import { describe, expect, it } from 'vitest';
import { idiomaDaPagina, idiomaSugerido } from './idioma';

describe('idioma da página', () => {
  it('vem do endereço', () => {
    expect(idiomaDaPagina('/')).toBe('pt');
    expect(idiomaDaPagina('/en/')).toBe('en');
    expect(idiomaDaPagina('/en')).toBe('en');
    expect(idiomaDaPagina('/entrar')).toBe('pt');
  });
});

describe('sugestão de idioma (sem redirecionar)', () => {
  it('sugere a outra versão quando o navegador pede outro idioma', () => {
    expect(idiomaSugerido('pt', ['en-IN', 'hi'], false)).toBe('en');
    expect(idiomaSugerido('en', ['pt-BR', 'en'], false)).toBe('pt');
  });
  it('não sugere quando o navegador já está no idioma da página', () => {
    expect(idiomaSugerido('pt', ['pt-PT'], false)).toBeNull();
    expect(idiomaSugerido('en', ['en-AU'], false)).toBeNull();
  });
  it('quem não fala nenhum dos dois recebe o inglês, mas só na versão em português', () => {
    expect(idiomaSugerido('pt', ['zh-CN'], false)).toBe('en');
    expect(idiomaSugerido('en', ['zh-CN'], false)).toBeNull();
  });
  it('não sugere depois que a pessoa escolheu', () => {
    expect(idiomaSugerido('pt', ['en-US'], true)).toBeNull();
  });
});

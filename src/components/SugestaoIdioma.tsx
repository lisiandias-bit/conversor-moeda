import { useState } from 'react';
import type { Idioma } from '../lib/casa';
import { tradutor } from '../lib/i18n';
import { IDIOMAS, idiomaSugerido, jaEscolheuIdioma, lembrarEscolhaIdioma, URL_IDIOMA } from '../lib/idioma';
import { IconeFechar } from './Icones';

// Faixa discreta que oferece a outra versão quando o navegador pede outro idioma.
// Não redireciona: a pessoa decide. O texto vem no idioma sugerido, que é o que ela lê.
export function SugestaoIdioma({ idioma }: { idioma: Idioma }) {
  const [sugerido, setSugerido] = useState(() => idiomaSugerido(idioma, navigator.languages ?? [], jaEscolheuIdioma()));
  if (!sugerido) return null;
  const t = tradutor(sugerido);
  const hreflang = IDIOMAS.find((i) => i.id === sugerido)!.hreflang;
  return (
    <div className="sugestao-idioma" lang={hreflang}>
      <a href={URL_IDIOMA[sugerido]} hrefLang={hreflang} onClick={lembrarEscolhaIdioma}>
        {t('idioma.sugestao')} →
      </a>
      <button
        type="button"
        className="icone-botao"
        aria-label={t('idioma.fechar')}
        onClick={() => {
          lembrarEscolhaIdioma();
          setSugerido(null);
        }}
      >
        <IconeFechar />
      </button>
    </div>
  );
}

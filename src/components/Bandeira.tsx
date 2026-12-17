import { useState } from 'react';
import { urlBandeira } from '../lib/bandeiras';

/** Bandeira redonda da moeda; sem bandeira (ou offline, sem a imagem salva), mostra as duas primeiras letras do código. */
export function Bandeira({ codigo, tamanho = 24 }: { codigo: string; tamanho?: number }) {
  const url = urlBandeira(codigo);
  const [falhou, setFalhou] = useState<string | null>(null);
  const mostrarImagem = url && falhou !== url;
  return (
    <span className="bandeira" style={{ width: tamanho, height: tamanho }} aria-hidden="true">
      {mostrarImagem ? (
        <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFalhou(url)} />
      ) : (
        codigo.slice(0, 2)
      )}
    </span>
  );
}

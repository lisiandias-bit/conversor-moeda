/** Mostra em negrito os trechos de uma tradução marcados entre asteriscos (*Compartilhar*). */
export function Negrito({ texto }: { texto: string }) {
  return (
    <>
      {texto.split('*').map((parte, i) => (i % 2 === 1 ? <strong key={i}>{parte}</strong> : parte))}
    </>
  );
}

// Netlify Function: conversão de moedas com taxas de câmbio reais.
//
// Usa a API exchangerate.host (APILayer). A chave NUNCA vive no código nem no
// repositório: é lida de process.env.EXCHANGERATE_KEY, configurada nas
// variáveis de ambiente do site na Netlify (Site configuration > Environment
// variables).

const ENDPOINT = 'https://api.exchangerate.host/convert';

// Resposta JSON uniforme, consumida pelo front-end.
function responder(statusCode, corpo) {
  return {
    statusCode,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(corpo)
  };
}

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') {
    return responder(405, { ok: false, erro: 'Método não permitido. Use POST.' });
  }

  const chave = process.env.EXCHANGERATE_KEY;
  if (!chave) {
    return responder(500, { ok: false, erro: 'A chave EXCHANGERATE_KEY não está configurada no servidor.' });
  }

  let pedido;
  try {
    pedido = JSON.parse(event.body || '{}');
  } catch {
    return responder(400, { ok: false, erro: 'Corpo do pedido inválido (esperado JSON).' });
  }

  const quantia = Number(pedido.quantia);
  const origem = pedido.origem;
  const destino = pedido.destino;
  if (!Number.isFinite(quantia) || quantia < 0 || !origem || !destino) {
    return responder(400, { ok: false, erro: 'Faltam dados: envie quantia, origem e destino.' });
  }

  // O endpoint /convert recebe tudo na query string; a chave vai em access_key.
  const parametros = new URLSearchParams({
    access_key: chave,
    from: String(origem).toUpperCase(),
    to: String(destino).toUpperCase(),
    amount: String(quantia)
  });

  try {
    const resposta = await fetch(ENDPOINT + '?' + parametros.toString());

    if (!resposta.ok) {
      const detalhe = await resposta.text();
      console.error('Erro do exchangerate.host:', resposta.status, detalhe);
      return responder(502, {
        ok: false,
        erro: 'A API de câmbio recusou o pedido (HTTP ' + resposta.status + ').'
      });
    }

    const dados = await resposta.json();

    // A API sinaliza problemas com success:false e um bloco error.
    if (dados.success === false) {
      const info = dados.error && dados.error.info ? dados.error.info : 'pedido inválido';
      console.error('Erro do exchangerate.host:', dados.error);
      return responder(502, { ok: false, erro: 'A API de câmbio devolveu um erro: ' + info + '.' });
    }

    const valor = Number(dados.result);
    if (!Number.isFinite(valor)) {
      return responder(502, { ok: false, erro: 'A API de câmbio não devolveu um valor válido.' });
    }
    // info.rate = quantas unidades de destino valem 1 unidade de origem.
    const taxa = dados.info ? Number(dados.info.rate) : NaN;

    return responder(200, { ok: true, valor, taxa: Number.isFinite(taxa) ? taxa : null });
  } catch (falha) {
    console.error('Falha ao contactar o exchangerate.host:', falha);
    return responder(502, { ok: false, erro: 'Não foi possível contactar a API de câmbio.' });
  }
};

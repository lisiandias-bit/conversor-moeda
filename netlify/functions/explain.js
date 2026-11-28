// Netlify Function: gera uma explicação em linguagem natural para uma conversão.
//
// Usa a API da OpenAI. A chave NUNCA vive no código nem no repositório: é lida
// de process.env.OPENAI_API_KEY, configurada nas variáveis de ambiente do site
// na Netlify (Site configuration > Environment variables).

const ENDPOINT = 'https://api.openai.com/v1/chat/completions';
// Modelo escolhido. Se a tua conta não tiver acesso a este nome,
// troca-o por outro (por exemplo, "gpt-4o-mini").
const MODELO = 'gpt-5.4-mini';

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

  const chave = process.env.OPENAI_API_KEY;
  if (!chave) {
    return responder(500, { ok: false, erro: 'A chave OPENAI_API_KEY não está configurada no servidor.' });
  }

  let pedido;
  try {
    pedido = JSON.parse(event.body || '{}');
  } catch {
    return responder(400, { ok: false, erro: 'Corpo do pedido inválido (esperado JSON).' });
  }

  const quantia = Number(pedido.quantia);
  const valor = Number(pedido.valor);
  const taxa = Number(pedido.taxa);
  const origem = pedido.origem;
  const destino = pedido.destino;
  if (!Number.isFinite(quantia) || !Number.isFinite(valor) || !origem || !destino) {
    return responder(400, { ok: false, erro: 'Faltam dados: envie quantia, valor, origem e destino.' });
  }

  // Damos à IA apenas os números já calculados, para ela não inventar dados.
  const conversao = quantia + ' ' + origem + ' = ' + valor + ' ' + destino +
    (Number.isFinite(taxa) ? ' (taxa: 1 ' + origem + ' = ' + taxa + ' ' + destino + ')' : '');

  const instrucoes =
    'És o assistente de um conversor de moedas. Explica a conversão em 1 ou 2 ' +
    'frases, em português de Portugal, com tom claro e útil. Usa apenas os números ' +
    'fornecidos e não inventes dados, previsões nem conselhos financeiros. ' +
    'Responde apenas com o texto da explicação.';

  try {
    const resposta = await fetch(ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + chave
      },
      body: JSON.stringify({
        model: MODELO,
        messages: [
          { role: 'system', content: instrucoes },
          { role: 'user', content: 'Conversão: ' + conversao + '.' }
        ]
      })
    });

    if (!resposta.ok) {
      const detalhe = await resposta.text();
      console.error('Erro da OpenAI:', resposta.status, detalhe);
      return responder(502, {
        ok: false,
        erro: 'A API da OpenAI recusou o pedido (HTTP ' + resposta.status + ').'
      });
    }

    const dados = await resposta.json();
    const texto = dados.choices?.[0]?.message?.content?.trim();
    if (!texto) {
      return responder(502, { ok: false, erro: 'A IA não devolveu nenhum texto.' });
    }

    return responder(200, { ok: true, texto });
  } catch (falha) {
    console.error('Falha ao contactar a OpenAI:', falha);
    return responder(502, { ok: false, erro: 'Não foi possível contactar a API da OpenAI.' });
  }
};

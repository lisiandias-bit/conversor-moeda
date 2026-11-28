// Valores fictícios: cada unidade da moeda vale este número de centavos de real.
// Exemplo: 1 USD vale 500 centavos de real, ou 5 BRL.
// Servem para preencher os seletores e mostrar a pré-visualização da taxa.
// A conversão do valor apresentado é pedida à API de câmbio (ver pedirConversao abaixo).
const moedas = {
  BRL: { nome: 'Real brasileiro', base: 100 },
  USD: { nome: 'Dólar dos EUA', base: 500 },
  EUR: { nome: 'Euro', base: 600 },
  GBP: { nome: 'Libra esterlina', base: 750 }
};
const form = document.querySelector('#conversor');
const quantia = document.querySelector('#quantia');
const origem = document.querySelector('#origem');
const destino = document.querySelector('#destino');
const taxa = document.querySelector('#taxa');
const erro = document.querySelector('#erro');

// Os dois seletores usam a mesma tabela para evitar opções inconsistentes.
for (const [codigo, moeda] of Object.entries(moedas)) {
  const nome = codigo + ' — ' + moeda.nome;
  origem.add(new Option(nome, codigo));
  destino.add(new Option(nome, codigo));
}

// Mostra a taxa no sentido escolhido. O cálculo usa a razão completa.
function descricaoTaxa() {
  const razao = moedas[origem.value].base / moedas[destino.value].base;
  const texto = razao.toLocaleString('pt-BR', { maximumFractionDigits: 6 });
  return '1 ' + origem.value + ' ≈ ' + texto + ' ' + destino.value;
}
function mostrarTaxa() {
  taxa.textContent = 'Taxas fixas de demonstração.';
  if (origem.value && destino.value) {
    taxa.textContent += ' ' + descricaoTaxa();
  }
}
origem.addEventListener('change', mostrarTaxa);
destino.addEventListener('change', mostrarTaxa);

// Limpa a mensagem enquanto o utilizador corrige o valor.
quantia.addEventListener('input', () => {
  quantia.removeAttribute('aria-invalid');
  erro.textContent = '';
});
function formatarValor(centavos, codigo) {
  return (centavos / 100).toLocaleString('pt-BR', {
    style: 'currency', currency: codigo, currencyDisplay: 'code'
  });
}

// Escreve no histórico a conversão devolvida pela API de câmbio e devolve o
// elemento criado, para se poder preencher depois a explicação da IA.
function registarConversao(centavos, valorConvertido, taxaConvertida) {
  const linha = document.querySelector('#linha').content.cloneNode(true);
  const item = linha.firstElementChild;
  item.querySelector('.valor').textContent = formatarValor(Math.round(valorConvertido * 100), destino.value);
  const texto = taxaConvertida.toLocaleString('pt-BR', { maximumFractionDigits: 6 });
  item.querySelector('.detalhe').textContent =
    formatarValor(centavos, origem.value) + ' · 1 ' + origem.value + ' ≈ ' + texto + ' ' + destino.value;
  // O parágrafo .explicacao fica vazio até a IA responder.
  const agora = new Date();
  const data = item.querySelector('time');
  data.dateTime = agora.toISOString();
  data.textContent = agora.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
  document.querySelector('#vazio').hidden = true;
  document.querySelector('#historico').prepend(linha);
  return item;
}

// Pede a conversão à Netlify Function, que consulta a API exchangerate.host.
// A chave da API só existe no servidor (process.env.EXCHANGERATE_KEY).
// Em caso de falha, lança um Error com uma mensagem legível.
async function pedirConversao(valor, moedaOrigem, moedaDestino) {
  const resposta = await fetch('/.netlify/functions/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ quantia: valor, origem: moedaOrigem, destino: moedaDestino })
  });

  // A função devolve sempre JSON; se não der para ler, tratamos como falha.
  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok || !dados || dados.ok !== true || !Number.isFinite(dados.valor)) {
    const motivo = dados && dados.erro ? ' ' + dados.erro : '';
    throw new Error(motivo);
  }
  return dados;
}

// Pede à IA uma explicação em linguagem natural para a conversão já feita.
// É opcional: se falhar, a conversão continua visível na página.
async function pedirExplicacao(dados) {
  const resposta = await fetch('/.netlify/functions/explain', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados)
  });
  const corpo = await resposta.json().catch(() => null);
  if (!resposta.ok || !corpo || corpo.ok !== true || typeof corpo.texto !== 'string') {
    throw new Error('explicação indisponível');
  }
  const texto = corpo.texto.trim();
  if (!texto) {
    throw new Error('explicação vazia');
  }
  return texto;
}

form.addEventListener('submit', async (evento) => {
  evento.preventDefault(); // Envia o pedido à função, sem recarregar a página.
  const texto = quantia.value.trim();

  // Aceita zero, até 9 algarismos inteiros e até 2 decimais, com vírgula ou ponto.
  // Rejeita números negativos, símbolos e separadores de milhares.
  if (!/^\d{1,9}([.,]\d{1,2})?$/.test(texto)) {
    erro.textContent = 'Use de 1 a 9 algarismos antes da vírgula e até 2 casas decimais. Exemplo: 1250,50.';
    quantia.setAttribute('aria-invalid', 'true');
    quantia.focus();
    return;
  }
  if (!origem.value || !destino.value) {
    erro.textContent = 'Escolha a moeda de origem e a moeda de destino.';
    return;
  }

  // Lê os centavos como inteiros. Arredonda apenas o resultado final ao centavo.
  const [inteira, decimal = ''] = texto.replace(',', '.').split('.');
  const centavos = Number(inteira) * 100 + Number(decimal.padEnd(2, '0'));
  const valorPedido = centavos / 100;

  // Loading state: bloqueia o botão e indica que a conversão está em curso.
  const botao = form.querySelector('button[type="submit"]');
  const rotulo = botao.textContent;
  botao.disabled = true;
  botao.textContent = 'A converter…';
  erro.textContent = '';
  quantia.removeAttribute('aria-invalid');

  // Guardamos o item criado e os dados da conversão para, depois de libertar o
  // botão, pedir a explicação à IA sem bloquear a interface.
  let item = null;
  let conversao = null;

  try {
    const dados = await pedirConversao(valorPedido, origem.value, destino.value);
    // Usa a taxa devolvida pela API de câmbio; se não vier, recorre à razão local como reserva.
    const taxaConvertida = Number.isFinite(dados.taxa) && dados.taxa > 0
      ? dados.taxa
      : moedas[origem.value].base / moedas[destino.value].base;
    item = registarConversao(centavos, dados.valor, taxaConvertida);
    conversao = {
      quantia: valorPedido,
      valor: dados.valor,
      taxa: taxaConvertida,
      origem: origem.value,
      destino: destino.value
    };
  } catch (falha) {
    erro.textContent = 'Não foi possível converter.' +
      (falha && falha.message ? ' ' + falha.message : '') + ' Tente novamente.';
  } finally {
    botao.disabled = false;
    botao.textContent = rotulo;
  }

  // A explicação da IA é um extra: se falhar, limpamos o texto de progresso e
  // deixamos a conversão como está.
  if (item && conversao) {
    const alvo = item.querySelector('.explicacao');
    alvo.textContent = 'A gerar explicação…';
    try {
      alvo.textContent = await pedirExplicacao(conversao);
    } catch {
      alvo.textContent = '';
    }
  }
});

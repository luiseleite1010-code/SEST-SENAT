/**
 * Cloudflare Worker — Proxy Medusa Pay
 * Arquivo: api/pix.js
 *
 * Rota: GET /api/pix?acao=gerar_pix&valor=XX&nome=...&email=...&cpf=...
 *
 * Configure as variáveis de ambiente no painel do Cloudflare Workers:
 *   MEDUSA_API_KEY  — sua chave de API
 *   MEDUSA_BASE_URL — URL base da Medusa Pay
 */

addEventListener('fetch', event => {
  event.respondWith(handleRequest(event.request));
});

async function handleRequest(request) {
  /* Permite apenas GET */
  if (request.method !== 'GET') {
    return jsonResponse({ sucesso: false, erro: 'Método não permitido' }, 405);
  }

  /* Lê parâmetros da query string */
  const url    = new URL(request.url);
  const acao   = url.searchParams.get('acao')  || '';
  const valor  = url.searchParams.get('valor') || '';
  const nome   = url.searchParams.get('nome')  || '';
  const email  = url.searchParams.get('email') || '';
  const cpf    = url.searchParams.get('cpf')   || '';

  /* Valida campos obrigatórios */
  if (acao !== 'gerar_pix') {
    return jsonResponse({ sucesso: false, erro: 'Ação inválida' }, 400);
  }
  if (!valor || !nome || !email) {
    return jsonResponse({ sucesso: false, erro: 'Parâmetros obrigatórios ausentes' }, 400);
  }

  /* Obtém as variáveis de ambiente */
  const apiKey  = typeof MEDUSA_API_KEY  !== 'undefined' ? MEDUSA_API_KEY  : '';
  const baseUrl = typeof MEDUSA_BASE_URL !== 'undefined' ? MEDUSA_BASE_URL : '';

  if (!apiKey || !baseUrl) {
    return jsonResponse({ sucesso: false, erro: 'Configuração de API ausente no servidor' }, 500);
  }

  try {
    /* Chama a Medusa Pay */
    const medusaResp = await fetch(`${baseUrl}/v1/pix/cobrar`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        valor:     parseFloat(valor),
        pagador: {
          nome:  nome,
          email: email,
          cpf:   cpf
        },
        descricao: 'Inscrição em curso — SEST SENAT',
        expiracao: 3600  /* 1 hora em segundos */
      })
    });

    const data = await medusaResp.json();

    if (!medusaResp.ok || data.erro) {
      return jsonResponse({
        sucesso: false,
        erro: data.mensagem || data.erro || 'Erro ao gerar cobrança Pix'
      }, 400);
    }

    /* Retorna o código copia-e-cola ao frontend */
    return jsonResponse({
      sucesso:    true,
      copia_cola: data.pixCopiaECola || data.copia_cola || data.qrcode || '',
      txid:       data.txid || data.id || '',
      expiracao:  data.expiracao || ''
    });

  } catch (err) {
    return jsonResponse({
      sucesso: false,
      erro:    'Falha de comunicação com a Medusa Pay: ' + err.message
    }, 502);
  }
}

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), {
    status: status || 200,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

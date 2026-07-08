const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = 3001;
const TOKEN = "APP_USR-8994816777129240-052517-c89f31f9f747b822cec9dfdfc54ece96-319387696";

const server = http.createServer((req, res) => {
  // Configurar CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  if (req.method === 'POST' && req.url === '/criarCobrancaPix') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const valor = Number(data.valor);
        const email = data.email || 'teste@atchei.com.br';
        const clienteNome = data.clienteNome || 'Comprador Teste';
        const cpf = (data.cpf || '').replace(/\D/g, '') || '00000000000';
        
        const nameParts = clienteNome.trim().split(/\s+/);
        const firstName = nameParts[0] || 'Comprador';
        const lastName = nameParts.slice(1).join(' ') || 'Atchei';

        const mpBody = JSON.stringify({
          transaction_amount: valor,
          description: `Ingresso Atchei - Pedido ${data.pedidoId || Date.now()}`,
          payment_method_id: 'pix',
          payer: {
            email: email,
            first_name: firstName,
            last_name: lastName,
            identification: {
              type: cpf.length === 14 ? 'CNPJ' : 'CPF',
              number: cpf
            }
          }
        });

        const options = {
          hostname: 'api.mercadopago.com',
          path: '/v1/payments',
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${TOKEN}`,
            'Content-Type': 'application/json',
            'X-Idempotency-Key': `${data.pedidoId || Date.now()}_${Date.now()}`
          }
        };

        const mpReq = https.request(options, (mpRes) => {
          let mpData = '';
          mpRes.on('data', chunk => {
            mpData += chunk;
          });
          mpRes.on('end', () => {
            res.writeHead(mpRes.statusCode, { 'Content-Type': 'application/json' });
            res.end(mpData);
          });
        });

        mpReq.on('error', (err) => {
          console.error("Erro na chamada do Mercado Pago:", err);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });

        mpReq.write(mpBody);
        mpReq.end();
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'JSON inválido' }));
      }
    });
    return;
  }

  if (req.method === 'POST' && req.url === '/enviarRepassePix') {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        const data = JSON.parse(body);
        const amount = Number(data.amount);
        const pixKey = data.pixKey;
        const pixKeyType = data.pixKeyType;
        const repasseId = `rep_${data.eventId || Date.now()}_${Date.now()}`;

        const mpBody = JSON.stringify({
          amount: amount,
          client_reference: repasseId,
          payment_method_id: 'pix',
          destination: {
            type: 'bank_account',
            bank_account: {
              pix_key: pixKey,
              pix_key_type: pixKeyType === 'phone' ? 'phone' : pixKeyType === 'cnpj' ? 'cnpj' : pixKeyType === 'email' ? 'email' : pixKeyType === 'random' ? 'evp' : 'cpf'
            }
          }
        });

        const options = {
          hostname: 'api.mercadopago.com',
          path: '/v1/payouts',
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${TOKEN}`,
            'Content-Type': 'application/json',
            'X-Idempotency-Key': `${repasseId}_${Date.now()}`
          }
        };

        const mpReq = https.request(options, (mpRes) => {
          let mpData = '';
          mpRes.on('data', chunk => {
            mpData += chunk;
          });
          mpRes.on('end', () => {
            res.writeHead(mpRes.statusCode, { 'Content-Type': 'application/json' });
            res.end(mpData);
          });
        });

        mpReq.on('error', (err) => {
          console.error("Erro no repasse Mercado Pago:", err);
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({ error: err.message }));
        });

        mpReq.write(mpBody);
        mpReq.end();
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'JSON inválido' }));
      }
    });
    return;
  }

  if (req.method === 'GET' && req.url.startsWith('/checarStatus')) {
    const urlObj = new URL(req.url, `http://${req.headers.host}`);
    const paymentId = urlObj.searchParams.get('id');

    if (!paymentId) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'ID ausente' }));
      return;
    }

    const options = {
      hostname: 'api.mercadopago.com',
      path: `/v1/payments/${paymentId}`,
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${TOKEN}`
      }
    };

    const mpReq = https.request(options, (mpRes) => {
      let mpData = '';
      mpRes.on('data', chunk => {
        mpData += chunk;
      });
      mpRes.on('end', () => {
        res.writeHead(mpRes.statusCode, { 'Content-Type': 'application/json' });
        res.end(mpData);
      });
    });

    mpReq.on('error', (err) => {
      res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: err.message }));
    });

    mpReq.end();
    return;
  }

  res.writeHead(404);
  res.end('Nao encontrado');
});

server.listen(PORT, () => {
  console.log(`Servidor local do Pix rodando em http://localhost:${PORT}`);
});

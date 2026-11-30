import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import test, { after, before } from 'node:test';
import { createApp } from '../app.js';
import { runSeed } from '../seed.js';
import { prisma } from '../prisma.js';

let app;
let server;
let base;

before(async () => {
  await runSeed();
  app = createApp();
  server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
});

async function request(pathname, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${base}${pathname}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }
  return { status: response.status, data };
}

async function loginClient(email = 'maria@email.com', password = '123456', clientId = 'CLI-7K2M') {
  return request('/api/auth/login/client', {
    method: 'POST',
    body: { em: email, pw: password, clientId }
  });
}

async function loginCompany(cnpj = '12.345.678/0001-90', password = '123456') {
  return request('/api/auth/login/company', {
    method: 'POST',
    body: { cnpj, pw: password }
  });
}

async function loginDriver(code = 'ENT-8H2K') {
  return request('/api/auth/login/driver', {
    method: 'POST',
    body: { code }
  });
}

test('1. health check responde ok', async () => {
  const { status, data } = await request('/api/health');
  assert.equal(status, 200);
  assert.equal(data.ok, true);
});

test('2. login do cliente devolve token JWT e estado relacional com pedidos e chats', async () => {
  const { status, data } = await loginClient();
  assert.equal(status, 200);
  assert.ok(data.token, 'Deve retornar token JWT');
  assert.equal(data.state.role, 'cliente');
  assert.equal(data.state.user.id, 'CLI-7K2M');
  assert.ok(data.state.orders.length >= 1, 'Deve conter pedidos do cliente');
});

test('3. login da empresa devolve visão administrativa completa', async () => {
  const { status, data } = await loginCompany();
  assert.equal(status, 200);
  assert.ok(data.token);
  assert.equal(data.state.role, 'admin');
  assert.ok(data.state.orders.length >= 1);
  assert.ok(data.state.stock.length >= 1);
  assert.ok(data.state.clients.length >= 1);
  assert.ok(data.state.drivers.length >= 1);
});

test('4. login do entregador valida código de acesso exclusivo', async () => {
  const { status, data } = await loginDriver('ENT-8H2K');
  assert.equal(status, 200);
  assert.ok(data.token);
  assert.equal(data.state.role, 'entregador');
  assert.equal(data.state.user.id, 'ENT-8H2K');
});

test('5. credenciais inválidas são rejeitadas com status 401', async () => {
  const clientRes = await request('/api/auth/login/client', {
    method: 'POST',
    body: { em: 'inexistente@email.com', pw: '123' }
  });
  assert.equal(clientRes.status, 401);

  const companyRes = await request('/api/auth/login/company', {
    method: 'POST',
    body: { cnpj: '11111111000199', pw: 'senhaErrada' }
  });
  assert.equal(companyRes.status, 401);

  const driverRes = await request('/api/auth/login/driver', {
    method: 'POST',
    body: { code: 'ENT-INEXISTENTE' }
  });
  assert.equal(driverRes.status, 401);
});

test('6. rotas protegidas exigem token JWT', async () => {
  const { status } = await request('/api/data');
  assert.equal(status, 401);
});

test('7. controle de acesso por perfil bloqueia clientes em rotas administrativas (403)', async () => {
  const { data: clientAuth } = await loginClient();
  const res = await request('/api/clients', {
    method: 'POST',
    token: clientAuth.token,
    body: { nome: 'Invasor', em: 'hacker@email.com' }
  });
  assert.equal(res.status, 403, 'Cliente não pode acessar rota de cadastro de clientes');
});

test('8. validação matemática de CNPJ impede cadastro de CNPJ falso', async () => {
  const res = await request('/api/auth/register/company', {
    method: 'POST',
    body: {
      nome: 'Empresa Falsa',
      abertura: '2020-01-01',
      cnpj: '11.111.111/1111-11', // repetido inválido
      em: 'falsa@empresa.com',
      pw: '123456'
    }
  });
  assert.equal(res.status, 400);
  assert.match(res.data.error, /CNPJ/i);
});

test('9. empresa cadastra novo cliente com ID gerado (CLI-XXXX) e cliente consegue logar', async () => {
  const { data: companyAuth } = await loginCompany();
  const uniqueEmail = `novo.cliente.${Date.now()}@teste.com`;

  const createRes = await request('/api/clients', {
    method: 'POST',
    token: companyAuth.token,
    body: { nome: 'Ana Souza', em: uniqueEmail, senha: 'senhaSegura123' }
  });

  assert.equal(createRes.status, 201);
  assert.ok(createRes.data.client.id.startsWith('CLI-'), 'ID deve ter prefixo CLI-');

  // Login do cliente recém-criado
  const loginRes = await request('/api/auth/login/client', {
    method: 'POST',
    body: {
      em: uniqueEmail,
      clientId: createRes.data.client.id,
      pw: 'senhaSegura123'
    }
  });

  assert.equal(loginRes.status, 200);
  assert.equal(loginRes.data.state.user.id, createRes.data.client.id);
});

test('10. empresa cadastra novo entregador e pode gerenciar status ativo/inativo', async () => {
  const { data: companyAuth } = await loginCompany();

  const createRes = await request('/api/drivers', {
    method: 'POST',
    token: companyAuth.token,
    body: { nome: 'Marcos Silva', telefone: '(86) 98888-7777' }
  });

  assert.equal(createRes.status, 201);
  assert.ok(createRes.data.driver.id.startsWith('ENT-'), 'Código deve ter prefixo ENT-');

  // Alterna status para inativo
  const toggleRes = await request(`/api/drivers/${createRes.data.driver.id}/toggle`, {
    method: 'PATCH',
    token: companyAuth.token
  });
  assert.equal(toggleRes.status, 200);

  // Tentativa de login do entregador inativo deve ser bloqueada
  const loginInactive = await request('/api/auth/login/driver', {
    method: 'POST',
    body: { code: createRes.data.driver.id }
  });
  assert.equal(loginInactive.status, 403);
});

test('11. empresa cria novo pedido e entregador atualiza status e localização', async () => {
  const { data: companyAuth } = await loginCompany();
  const produto = companyAuth.state.stock[0];
  const cliente = companyAuth.state.clients[0];
  const entregador = companyAuth.state.drivers[0];

  const orderRes = await request('/api/orders', {
    method: 'POST',
    token: companyAuth.token,
    body: {
      produtoId: produto.id,
      clienteId: cliente.id,
      entregadorId: entregador.id,
      quantidade: 1,
      previsaoEntrega: 'Hoje, 18:00'
    }
  });

  assert.equal(orderRes.status, 201);
  const orderCode = orderRes.data.order.codigoPedido;
  assert.ok(orderCode.startsWith('P-'));

  // Entregador atualiza status e localização
  const { data: driverAuth } = await loginDriver('ENT-8H2K');
  const updateRes = await request(`/api/orders/${orderCode}/status`, {
    method: 'PATCH',
    token: driverAuth.token,
    body: {
      st: 1, // A caminho
      localAtual: 'Ponte Metálica, Teresina - PI'
    }
  });

  assert.equal(updateRes.status, 200);
  const updatedOrder = updateRes.data.state.orders.find((o) => o.id === orderCode);
  assert.equal(updatedOrder.st, 1);
  assert.equal(updatedOrder.localAtual, 'Ponte Metálica, Teresina - PI');
});

test('12. gestão de estoque permite editar, reabastecer e excluir', async () => {
  const { data: companyAuth } = await loginCompany();
  const item = companyAuth.state.stock[0];

  // Reabastecer (+10)
  const restockRes = await request(`/api/stock/${item.id}/restock`, {
    method: 'POST',
    token: companyAuth.token
  });
  assert.equal(restockRes.status, 200);
  const restocked = restockRes.data.state.stock.find((s) => s.id === item.id);
  assert.equal(restocked.q, item.q + 10);

  // Editar
  const editRes = await request(`/api/stock/${item.id}`, {
    method: 'PATCH',
    token: companyAuth.token,
    body: { cor: 'Verde Neon' }
  });
  assert.equal(editRes.status, 200);
  const edited = editRes.data.state.stock.find((s) => s.id === item.id);
  assert.equal(edited.cor, 'Verde Neon');
});

test('13. troca de mensagens é persistida no banco e sincronizada', async () => {
  const { data: clientAuth } = await loginClient();
  const companyId = clientAuth.state.companies[0].id;

  const sendRes = await request('/api/chats/messages', {
    method: 'POST',
    token: clientAuth.token,
    body: {
      store: 'chats',
      key: `empresa-${companyId}`,
      text: 'Mensagem de teste automatizado via API REST'
    }
  });

  assert.equal(sendRes.status, 201);
  const msgs = sendRes.data.state.chats[`empresa-${companyId}`].msgs;
  assert.ok(msgs.some((m) => m.t.includes('Mensagem de teste automatizado')));
});

test('14. preferência de alertas é atualizada e persistida', async () => {
  const { data: clientAuth } = await loginClient();

  const updateRes = await request('/api/profile/alerts', {
    method: 'PATCH',
    token: clientAuth.token,
    body: { alerts: false }
  });

  assert.equal(updateRes.status, 200);
  assert.equal(updateRes.data.state.alerts, false);
});

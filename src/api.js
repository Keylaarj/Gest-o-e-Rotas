const TOKEN_KEY = 'gestao-rotas-token';

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let token =
  typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null;

function clearToken() {
  token = null;
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body)
    });
  } catch (err) {
    throw new ApiError(
      'Não foi possível conectar ao servidor API. Certifique-se de que o backend está em execução.',
      0
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearToken();
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new Event('gestao-rotas:unauthorized'));
      }
    }

    const errorMsg =
      data.error ||
      data.message ||
      (response.status === 502 || response.status === 503
        ? 'Servidor indisponível no momento.'
        : response.status === 404
          ? 'Recurso não encontrado no servidor.'
          : 'Não foi possível concluir a operação.');

    throw new ApiError(errorMsg, response.status);
  }

  return data;
}

export const api = {
  hasToken: () => Boolean(token),
  setToken(value) {
    token = value || null;
    if (typeof window !== 'undefined') {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      else window.localStorage.removeItem(TOKEN_KEY);
    }
  },
  clearToken,
  loginClient: (email, senha, clientId) =>
    request('/auth/login/client', {
      method: 'POST',
      body: {
        email: email?.trim(),
        em: email?.trim(),
        senha: senha?.trim(),
        pw: senha?.trim(),
        clienteId: clientId?.trim().toUpperCase(),
        clientId: clientId?.trim().toUpperCase(),
        id: clientId?.trim().toUpperCase()
      },
      auth: false
    }),
  loginCompany: (cnpjOrEmail, senha) =>
    request('/auth/login/company', {
      method: 'POST',
      body: {
        cnpj: cnpjOrEmail?.trim(),
        email: cnpjOrEmail?.trim(),
        em: cnpjOrEmail?.trim(),
        senha: senha?.trim(),
        pw: senha?.trim()
      },
      auth: false
    }),
  loginDriver: (codigoAcesso) =>
    request('/auth/login/driver', {
      method: 'POST',
      body: {
        codigoAcesso: codigoAcesso?.trim().toUpperCase(),
        code: codigoAcesso?.trim().toUpperCase(),
        pw: codigoAcesso?.trim().toUpperCase()
      },
      auth: false
    }),
  registerCompany: (data) =>
    request('/auth/register/company', {
      method: 'POST',
      body: {
        ...data,
        email: data.email || data.em,
        em: data.email || data.em,
        senha: data.senha || data.pw,
        pw: data.senha || data.pw
      },
      auth: false
    }),
  logout: () => request('/auth/logout', { method: 'POST' }),
  getSession: () => request('/session'),
  getData: () => request('/data'),
  createClient: (data) => request('/clients', { method: 'POST', body: data }),
  createDriver: (data) => request('/drivers', { method: 'POST', body: data }),
  toggleDriverStatus: (id) =>
    request(`/drivers/${encodeURIComponent(id)}/toggle`, { method: 'PATCH' }),
  createOrder: (data) => request('/orders', { method: 'POST', body: data }),
  updateOrderStatus: (id, st, localAtual, observacao) =>
    request(`/orders/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { st, localAtual, observacao }
    }),
  updateStock: (id, data) =>
    request(`/stock/${id}`, { method: 'PATCH', body: data }),
  restockStock: (id) => request(`/stock/${id}/restock`, { method: 'POST' }),
  deleteStock: (id) => request(`/stock/${id}`, { method: 'DELETE' }),
  sendMessage: (store, key, text) =>
    request('/chats/messages', { method: 'POST', body: { store, key, text } }),
  updateAlerts: (alerts) =>
    request('/profile/alerts', { method: 'PATCH', body: { alerts } })
};

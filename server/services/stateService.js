import { prisma } from '../prisma.js';

export const STATUS_TO_INT = {
  EM_PREPARACAO: 0,
  A_CAMINHO: 1,
  ENTREGUE: 2,
  '0': 0,
  '1': 1,
  '2': 2
};

export const INT_TO_STATUS = {
  0: 'EM_PREPARACAO',
  1: 'A_CAMINHO',
  2: 'ENTREGUE'
};

const formatTime = (date) => {
  if (!date) return '';
  const d = new Date(date);
  const now = new Date();
  const isToday = d.toDateString() === now.toDateString();
  if (isToday) {
    return d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  }
  return 'Ontem';
};

export async function buildStateFromDb(session) {
  if (!session || (!session.sub && !session.id)) return null;

  const role = String(session.role || '').toLowerCase();
  const userId = session.sub || session.id;

  if (role === 'cliente') {
    return buildClientState({ ...session, sub: userId, id: userId });
  }
  if (role === 'admin' || role === 'empresa') {
    return buildAdminState({ ...session, sub: userId, id: userId });
  }
  if (role === 'entregador') {
    return buildDriverState({ ...session, sub: userId, id: userId });
  }

  return null;
}

async function buildClientState(session) {
  const client = await prisma.cliente.findUnique({
    where: { id: session.sub },
    include: { empresa: true }
  });

  if (!client) return null;

  const orders = await prisma.pedido.findMany({
    where: { clienteId: client.id },
    include: { produto: true, entregador: true, empresa: true },
    orderBy: { createdAt: 'desc' }
  });

  const formattedOrders = orders.map((o) => ({
    id: o.codigoPedido,
    prod: o.produto.nome,
    cor: o.produto.cor,
    tam: o.produto.tamanho,
    qtd: o.quantidade,
    st: STATUS_TO_INT[o.status] ?? 0,
    cli: client.codigoCliente,
    dk: 'translog',
    entregador: o.entregador?.codigoPrefixo || null,
    empresaId: o.empresaId,
    localAtual: o.localAtual,
    latitude: o.latitude,
    longitude: o.longitude,
    previsaoEntrega: o.previsaoEntrega
  }));

  // Fetch messages involving this client
  const messages = await prisma.mensagem.findMany({
    where: { clienteId: client.id },
    orderBy: { enviadaEm: 'asc' }
  });

  const chats = {};

  // Company conversation
  const companyMsgs = messages.filter((m) => !m.pedidoCodigo);
  chats[`empresa-${client.empresa.id}`] = {
    nome: client.empresa.nome,
    outro: client.empresa.nome,
    msgs: companyMsgs.map((m) => ({
      me: m.remetenteTipo === 'CLIENTE' ? 1 : 0,
      t: m.conteudo,
      h: formatTime(m.enviadaEm)
    }))
  };

  // Driver / order conversations
  orders.forEach((o) => {
    if (!o.entregador) return;
    const orderMsgs = messages.filter((m) => m.pedidoCodigo === o.codigoPedido);
    chats[`entregador-${o.entregador.codigoPrefixo}-${o.codigoPedido}`] = {
      nome: `Entregador ${o.entregador.nome} — Pedido ${o.codigoPedido}`,
      outro: o.entregador.nome,
      cli: client.codigoCliente,
      msgs: orderMsgs.map((m) => ({
        me: m.remetenteTipo === 'CLIENTE' ? 1 : 0,
        t: m.conteudo,
        h: formatTime(m.enviadaEm)
      }))
    };
  });

  const driverMap = new Map();
  orders.forEach((o) => {
    if (o.entregador && !driverMap.has(o.entregador.id)) {
      driverMap.set(o.entregador.id, {
        id: o.entregador.codigoPrefixo,
        nome: o.entregador.nome,
        em: o.entregador.telefone || client.empresa.email,
        empresa: client.empresa.nome,
        empresaId: client.empresa.id
      });
    }
  });

  return {
    user: {
      nome: client.nome,
      em: client.email,
      id: client.codigoCliente,
      empresaId: client.empresaId
    },
    role: 'cliente',
    orders: formattedOrders,
    stock: [],
    chats,
    chatsA: {},
    clients: [],
    companies: [
      {
        id: client.empresa.id,
        nome: client.empresa.nome,
        cnpj: client.empresa.cnpj,
        em: client.empresa.email
      }
    ],
    drivers: Array.from(driverMap.values()),
    alerts: client.alertasAtivos
  };
}

async function buildAdminState(session) {
  const empresa = await prisma.empresa.findUnique({
    where: { id: session.empresaId || session.sub }
  });

  if (!empresa) return null;

  const [clients, drivers, stock, orders, messages] = await Promise.all([
    prisma.cliente.findMany({
      where: { empresaId: empresa.id },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.entregador.findMany({
      where: { empresaId: empresa.id },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.produto.findMany({
      where: { empresaId: empresa.id },
      orderBy: { id: 'asc' }
    }),
    prisma.pedido.findMany({
      where: { empresaId: empresa.id },
      include: { produto: true, entregador: true, cliente: true },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.mensagem.findMany({
      where: { empresaId: empresa.id },
      orderBy: { enviadaEm: 'asc' }
    })
  ]);

  const formattedOrders = orders.map((o) => ({
    id: o.codigoPedido,
    prod: o.produto.nome,
    cor: o.produto.cor,
    tam: o.produto.tamanho,
    qtd: o.quantidade,
    st: STATUS_TO_INT[o.status] ?? 0,
    cli: o.cliente.codigoCliente,
    dk: 'translog',
    entregador: o.entregador?.codigoPrefixo || null,
    empresaId: empresa.id,
    localAtual: o.localAtual,
    latitude: o.latitude,
    longitude: o.longitude,
    previsaoEntrega: o.previsaoEntrega
  }));

  const formattedStock = stock.map((s) => ({
    id: s.id,
    nome: s.nome,
    cor: s.cor,
    tam: s.tamanho,
    q: s.quantidade,
    min: s.estoqueMinimo,
    imagemUrl: s.imagemUrl,
    empresaId: empresa.id
  }));

  const chatsA = {};

  // Group client conversations
  clients.forEach((c) => {
    const cMsgs = messages.filter((m) => m.clienteId === c.id && !m.pedidoCodigo);
    chatsA[`cliente-${c.codigoCliente}`] = {
      nome: `Cliente ${c.nome}`,
      outro: c.nome,
      msgs: cMsgs.map((m) => ({
        me: m.remetenteTipo === 'EMPRESA' ? 1 : 0,
        t: m.conteudo,
        h: formatTime(m.enviadaEm)
      }))
    };
  });

  // Group driver conversations with company
  drivers.forEach((d) => {
    const dMsgs = messages.filter((m) => m.remetenteTipo === 'ENTREGADOR' && m.clienteId === d.id);
    chatsA[`entregador-${d.codigoPrefixo}-${empresa.id}`] = {
      nome: `Entregador ${d.nome} — ${empresa.nome}`,
      outro: d.nome,
      msgs: dMsgs.map((m) => ({
        me: m.remetenteTipo === 'EMPRESA' ? 1 : 0,
        t: m.conteudo,
        h: formatTime(m.enviadaEm)
      }))
    };
  });

  return {
    user: {
      nome: empresa.nome,
      em: empresa.email,
      id: empresa.cnpj,
      companyId: empresa.id
    },
    role: 'admin',
    orders: formattedOrders,
    stock: formattedStock,
    chats: {},
    chatsA,
    clients: clients.map((c) => ({
      id: c.codigoCliente,
      nome: c.nome,
      em: c.email,
      empresaId: empresa.id,
      alerts: c.alertasAtivos
    })),
    companies: [
      {
        id: empresa.id,
        nome: empresa.nome,
        cnpj: empresa.cnpj,
        em: empresa.email
      }
    ],
    drivers: drivers.map((d) => ({
      id: d.codigoPrefixo,
      nome: d.nome,
      em: d.telefone || empresa.email,
      empresa: empresa.nome,
      empresaId: empresa.id,
      ativo: d.ativo
    })),
    alerts: true
  };
}

async function buildDriverState(session) {
  const driver = await prisma.entregador.findUnique({
    where: { id: session.sub },
    include: { empresa: true }
  });

  if (!driver) return null;

  const [clients, orders, messages] = await Promise.all([
    prisma.cliente.findMany({ where: { empresaId: driver.empresaId } }),
    prisma.pedido.findMany({
      where: { empresaId: driver.empresaId },
      include: { produto: true, cliente: true, entregador: true },
      orderBy: { createdAt: 'desc' }
    }),
    prisma.mensagem.findMany({
      where: { empresaId: driver.empresaId },
      orderBy: { enviadaEm: 'asc' }
    })
  ]);

  const formattedOrders = orders.map((o) => ({
    id: o.codigoPedido,
    prod: o.produto.nome,
    cor: o.produto.cor,
    tam: o.produto.tamanho,
    qtd: o.quantidade,
    st: STATUS_TO_INT[o.status] ?? 0,
    cli: o.cliente.codigoCliente,
    dk: 'translog',
    entregador: o.entregador?.codigoPrefixo || null,
    empresaId: driver.empresaId,
    localAtual: o.localAtual,
    latitude: o.latitude,
    longitude: o.longitude,
    previsaoEntrega: o.previsaoEntrega
  }));

  const chats = {};
  const chatsA = {};

  // Driver chats with clients regarding orders
  orders
    .filter((o) => o.entregadorId === driver.id)
    .forEach((o) => {
      const orderMsgs = messages.filter((m) => m.pedidoCodigo === o.codigoPedido);
      chats[`entregador-${driver.codigoPrefixo}-${o.codigoPedido}`] = {
        nome: `Cliente ${o.cliente.nome} — Pedido ${o.codigoPedido}`,
        outro: o.cliente.nome,
        sharedName: `Entregador ${driver.nome} — Pedido ${o.codigoPedido}`,
        targetStore: 'chats',
        cli: o.cliente.codigoCliente,
        msgs: orderMsgs.map((m) => ({
          me: m.remetenteTipo === 'ENTREGADOR' ? 1 : 0,
          t: m.conteudo,
          h: formatTime(m.enviadaEm)
        }))
      };
    });

  // Driver chat with company
  const compMsgs = messages.filter((m) => m.clienteId === driver.id);
  chatsA[`entregador-${driver.codigoPrefixo}-${driver.empresa.id}`] = {
    nome: `Empresa: ${driver.empresa.nome}`,
    outro: driver.empresa.nome,
    sharedName: `Entregador ${driver.nome} — ${driver.empresa.nome}`,
    targetStore: 'chatsA',
    msgs: compMsgs.map((m) => ({
      me: m.remetenteTipo === 'ENTREGADOR' ? 1 : 0,
      t: m.conteudo,
      h: formatTime(m.enviadaEm)
    }))
  };

  return {
    user: {
      nome: driver.nome,
      em: driver.telefone || driver.empresa.email,
      id: driver.codigoPrefixo,
      companyId: driver.empresaId
    },
    role: 'entregador',
    orders: formattedOrders,
    stock: [],
    chats,
    chatsA,
    clients: clients.map((c) => ({
      id: c.codigoCliente,
      nome: c.nome,
      em: c.email
    })),
    companies: [
      {
        id: driver.empresa.id,
        nome: driver.empresa.nome,
        cnpj: driver.empresa.cnpj,
        em: driver.empresa.email
      }
    ],
    drivers: [
      {
        id: driver.codigoPrefixo,
        nome: driver.nome,
        em: driver.telefone,
        empresa: driver.empresa.nome,
        empresaId: driver.empresaId,
        ativo: driver.ativo
      }
    ],
    alerts: true
  };
}

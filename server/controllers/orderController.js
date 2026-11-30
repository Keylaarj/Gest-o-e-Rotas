import { prisma } from '../prisma.js';
import { generateUniqueCode } from '../utils/codeGenerator.js';
import { buildStateFromDb, INT_TO_STATUS, STATUS_TO_INT } from '../services/stateService.js';

const STATUS_LOCATIONS = {
  0: 'Centro de distribuição (Teresina - PI)',
  1: 'Av. Frei Serafim, Centro (Em trânsito)',
  2: 'Endereço de entrega do cliente'
};

const STATUS_COORDS = {
  0: { lat: -5.08921, lng: -42.8016 },
  1: { lat: -5.08551, lng: -42.8055 },
  2: { lat: -5.08012, lng: -42.8123 }
};

export async function createOrder(req, res) {
  try {
    const { produtoId, clienteId, entregadorId, quantidade, previsaoEntrega } = req.body;
    const empresaId = req.user.empresaId || req.user.id;

    const prodId = Number(produtoId);
    const qtd = Number(quantidade) || 1;

    const produto = await prisma.produto.findFirst({
      where: { id: prodId, empresaId }
    });
    if (!produto) {
      return res.status(404).json({ error: 'Produto selecionado não encontrado no estoque.' });
    }

    // Busca o cliente pelo codigoCliente ou pelo id do banco
    const client = await prisma.cliente.findFirst({
      where: {
        empresaId,
        OR: [{ id: String(clienteId) }, { codigoCliente: String(clienteId) }]
      }
    });
    if (!client) {
      return res.status(404).json({ error: 'Cliente destinatário não encontrado.' });
    }

    // Busca o entregador (opcional)
    let driver = null;
    if (entregadorId) {
      driver = await prisma.entregador.findFirst({
        where: {
          empresaId,
          OR: [{ id: String(entregadorId) }, { codigoPrefixo: String(entregadorId) }]
        }
      });
    }

    // Gera código único no formato P-XXXX (ex: P-1045)
    const codigoPedido = await generateUniqueCode('P', async (code) => {
      const found = await prisma.pedido.findUnique({ where: { codigoPedido: code } });
      return Boolean(found);
    });

    const defaultForecast = previsaoEntrega || 'Hoje, 16:00';
    const initialLocation = STATUS_LOCATIONS[0];
    const initialCoords = STATUS_COORDS[0];

    const order = await prisma.pedido.create({
      data: {
        codigoPedido,
        produtoId: produto.id,
        quantidade: qtd,
        status: 'EM_PREPARACAO',
        localAtual: initialLocation,
        latitude: initialCoords.lat,
        longitude: initialCoords.lng,
        previsaoEntrega: defaultForecast,
        clienteId: client.id,
        empresaId,
        entregadorId: driver ? driver.id : null
      }
    });

    // Registra entrada no Histórico de Entrega
    await prisma.historicoEntrega.create({
      data: {
        pedidoId: order.id,
        status: 'EM_PREPARACAO',
        localizacao: initialLocation,
        observacao: 'Pedido criado e encaminhado para preparação.',
        autorTipo: 'EMPRESA'
      }
    });

    // Atualiza quantidade do produto no estoque se aplicável
    if (produto.quantidade >= qtd) {
      await prisma.produto.update({
        where: { id: produto.id },
        data: { quantidade: produto.quantidade - qtd }
      });
    }

    const state = await buildStateFromDb(req.user);
    return res.status(201).json({ order, state });
  } catch (err) {
    console.error('Erro ao criar pedido:', err);
    return res.status(500).json({ error: 'Não foi possível registrar o novo pedido.' });
  }
}

export async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params; // codigoPedido (ex: P-1042)
    const { st, status, localAtual, observacao } = req.body;

    const newStatusInt = st !== undefined ? Number(st) : STATUS_TO_INT[status] ?? 0;
    const newStatusStr = INT_TO_STATUS[newStatusInt] || 'EM_PREPARACAO';

    const order = await prisma.pedido.findFirst({
      where: {
        OR: [{ codigoPedido: id }, { id }]
      }
    });

    if (!order) {
      return res.status(404).json({ error: 'Pedido não encontrado.' });
    }

    const newLocation = localAtual || STATUS_LOCATIONS[newStatusInt] || order.localAtual;
    const coords = STATUS_COORDS[newStatusInt] || { lat: order.latitude, lng: order.longitude };

    await prisma.pedido.update({
      where: { id: order.id },
      data: {
        status: newStatusStr,
        localAtual: newLocation,
        latitude: coords.lat,
        longitude: coords.lng,
        previsaoEntrega: newStatusInt === 2 ? 'Entregue com sucesso' : order.previsaoEntrega
      }
    });

    // Grava registro no histórico de auditoria de rota
    await prisma.historicoEntrega.create({
      data: {
        pedidoId: order.id,
        status: newStatusStr,
        localizacao: newLocation,
        observacao: observacao || `Status alterado para ${newStatusStr} por ${req.user.role}`,
        autorTipo: req.user.role === 'admin' ? 'EMPRESA' : 'ENTREGADOR'
      }
    });

    const state = await buildStateFromDb(req.user);
    return res.json({ ok: true, state });
  } catch (err) {
    console.error('Erro ao atualizar status do pedido:', err);
    return res.status(500).json({ error: 'Não foi possível atualizar o status do pedido.' });
  }
}

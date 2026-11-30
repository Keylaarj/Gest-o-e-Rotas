import { prisma } from '../prisma.js';
import { buildStateFromDb } from '../services/stateService.js';

export async function sendMessage(req, res) {
  try {
    const { store, key, text } = req.body;
    const content = String(text || '').trim();

    if (!content) {
      return res.status(400).json({ error: 'O conteúdo da mensagem não pode estar vazio.' });
    }

    const role = String(req.user.role || '').toLowerCase();
    let remetenteTipo = 'CLIENTE';
    if (role === 'admin' || role === 'empresa') remetenteTipo = 'EMPRESA';
    if (role === 'entregador') remetenteTipo = 'ENTREGADOR';

    let clienteId = null;
    let empresaId = req.user.empresaId || req.user.id;
    let pedidoCodigo = null;

    // Analisa o identificador da conversa:
    // Formato 1: "empresa-{empresaId}"
    // Formato 2: "cliente-{codigoCliente}"
    // Formato 3: "entregador-{codigoPrefixo}-{pedidoCodigo}"
    // Formato 4: "entregador-{codigoPrefixo}-{empresaId}"

    if (key.startsWith('empresa-')) {
      const targetEmpresaId = key.replace('empresa-', '');
      empresaId = targetEmpresaId;
      if (role === 'cliente') {
        clienteId = req.user.id;
      }
    } else if (key.startsWith('cliente-')) {
      const codigoCliente = key.replace('cliente-', '');
      const client = await prisma.cliente.findUnique({ where: { codigoCliente } });
      if (client) clienteId = client.id;
    } else if (key.startsWith('entregador-')) {
      const parts = key.split('-'); // ["entregador", "ENT-XXXX", "P-XXXX" ou "empresaId"]
      const driverCode = `${parts[1]}-${parts[2]}`;
      const suffix = parts.slice(3).join('-');

      if (suffix && suffix.startsWith('P-')) {
        pedidoCodigo = suffix;
        const order = await prisma.pedido.findUnique({
          where: { codigoPedido: suffix },
          include: { cliente: true }
        });
        if (order) {
          clienteId = order.cliente.id;
          empresaId = order.empresaId;
        }
      } else {
        // Chat entregador - empresa
        const driver = await prisma.entregador.findUnique({
          where: { codigoPrefixo: driverCode }
        });
        if (driver) {
          clienteId = driver.id; // usa o id do entregador como participante
          empresaId = driver.empresaId;
        }
      }
    }

    if (!clienteId && role === 'cliente') {
      clienteId = req.user.id;
    }

    if (!clienteId) {
      // Fallback para primeiro cliente da empresa
      const firstClient = await prisma.cliente.findFirst({ where: { empresaId } });
      if (firstClient) clienteId = firstClient.id;
    }

    if (!clienteId || !empresaId) {
      return res.status(400).json({ error: 'Destinatário da conversa não identificado.' });
    }

    await prisma.mensagem.create({
      data: {
        remetenteTipo,
        conteudo: content,
        clienteId,
        empresaId,
        pedidoCodigo
      }
    });

    const state = await buildStateFromDb(req.user);
    return res.status(201).json({ ok: true, state });
  } catch (err) {
    console.error('Erro ao enviar mensagem:', err);
    return res.status(500).json({ error: 'Não foi possível enviar a mensagem.' });
  }
}

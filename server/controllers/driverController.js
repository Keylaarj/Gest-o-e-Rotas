import { prisma } from '../prisma.js';
import { hashPassword } from '../utils/crypto.js';
import { generateUniqueCode } from '../utils/codeGenerator.js';
import { buildStateFromDb } from '../services/stateService.js';

export async function createDriver(req, res) {
  try {
    const { nome, em, telefone, codigoAcesso } = req.body;
    const driverName = String(nome || '').trim();
    const emailOrPhone = String(telefone || em || '').trim();
    const empresaId = req.user.empresaId || req.user.id;

    if (!driverName || driverName.length < 3) {
      return res.status(400).json({ error: 'Informe o nome completo do entregador.' });
    }

    // Gera código exclusivo no formato ENT-XXXX se não fornecido
    const codeToUse =
      codigoAcesso && String(codigoAcesso).trim().startsWith('ENT-')
        ? String(codigoAcesso).trim().toUpperCase()
        : await generateUniqueCode('ENT', async (code) => {
            const found = await prisma.entregador.findUnique({ where: { codigoPrefixo: code } });
            return Boolean(found);
          });

    const existing = await prisma.entregador.findUnique({
      where: { codigoPrefixo: codeToUse }
    });
    if (existing) {
      return res.status(409).json({ error: 'Já existe um entregador com este código de acesso.' });
    }

    const codigoAcessoHash = await hashPassword(codeToUse);

    const driver = await prisma.entregador.create({
      data: {
        codigoPrefixo: codeToUse,
        nome: driverName,
        telefone: emailOrPhone,
        codigoAcessoHash,
        empresaId,
        ativo: true
      }
    });

    const state = await buildStateFromDb(req.user);

    return res.status(201).json({
      driver: {
        id: driver.codigoPrefixo,
        nome: driver.nome,
        em: driver.telefone || emailOrPhone
      },
      state
    });
  } catch (err) {
    console.error('Erro ao cadastrar entregador:', err);
    return res.status(500).json({ error: 'Não foi possível cadastrar o entregador.' });
  }
}

export async function toggleDriverStatus(req, res) {
  try {
    const { id } = req.params; // codigoPrefixo
    const empresaId = req.user.empresaId || req.user.id;

    const driver = await prisma.entregador.findFirst({
      where: { codigoPrefixo: id, empresaId }
    });

    if (!driver) {
      return res.status(404).json({ error: 'Entregador não encontrado nesta empresa.' });
    }

    await prisma.entregador.update({
      where: { id: driver.id },
      data: { ativo: !driver.ativo }
    });

    const state = await buildStateFromDb(req.user);
    return res.json({ state });
  } catch (err) {
    console.error('Erro ao alterar status do entregador:', err);
    return res.status(500).json({ error: 'Não foi possível atualizar o status do entregador.' });
  }
}

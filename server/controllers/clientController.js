import { prisma } from '../prisma.js';
import { hashPassword, encryptSensitive } from '../utils/crypto.js';
import { generateUniqueCode } from '../utils/codeGenerator.js';
import { buildStateFromDb } from '../services/stateService.js';

export async function createClient(req, res) {
  try {
    const { nome, em, senha } = req.body;
    const clientName = String(nome || '').trim();
    const email = String(em || '').trim().toLowerCase();
    const initialPassword = String(senha || '').trim();
    const empresaId = req.user.empresaId || req.user.id;

    if (!clientName || clientName.length < 3) {
      return res.status(400).json({ error: 'Nome do cliente deve conter ao menos 3 caracteres.' });
    }

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: 'E-mail do cliente inválido.' });
    }

    // Verifica se já existe cliente com o mesmo e-mail
    const existing = await prisma.cliente.findUnique({
      where: { email }
    });
    if (existing) {
      return res.status(409).json({ error: 'Já existe um cliente cadastrado com este e-mail.' });
    }

    // Gera ID único no formato CLI-XXXX (ex: CLI-7K2M)
    const codigoCliente = await generateUniqueCode('CLI', async (code) => {
      const found = await prisma.cliente.findUnique({ where: { codigoCliente: code } });
      return Boolean(found);
    });

    // Criptografia simétrica AES-256-GCM para armazenamento seguro do ID sensível
    const idCriptografado = encryptSensitive(codigoCliente);

    // Se senha não fornecida, utiliza o próprio código gerado como senha inicial
    const passwordToHash = initialPassword || codigoCliente;
    const senhaHash = await hashPassword(passwordToHash);

    const client = await prisma.cliente.create({
      data: {
        codigoCliente,
        nome: clientName,
        email,
        senhaHash,
        idCriptografado,
        empresaId,
        alertasAtivos: true
      }
    });

    const state = await buildStateFromDb(req.user);

    return res.status(201).json({
      client: {
        id: client.codigoCliente,
        nome: client.nome,
        em: client.email
      },
      state
    });
  } catch (err) {
    console.error('Erro ao cadastrar cliente:', err);
    return res.status(500).json({ error: 'Não foi possível cadastrar o cliente.' });
  }
}

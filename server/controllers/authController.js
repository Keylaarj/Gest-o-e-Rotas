import { prisma } from '../prisma.js';
import {
  hashPassword,
  verifyPassword,
  signJwt
} from '../utils/crypto.js';
import { onlyDigits, validateCnpj } from '../utils/cnpj.js';
import { buildStateFromDb } from '../services/stateService.js';

export async function loginClient(req, res) {
  try {
    const { em, email, pw, senha, clientId, clienteId, id } = req.body;
    const clientCode = (clienteId || clientId || id || '').trim().toUpperCase();
    const clientEmail = String(email || em || '').trim().toLowerCase();
    const password = String(senha || pw || '').trim();

    if (!clientEmail) {
      return res.status(400).json({ error: 'E-mail do cliente é obrigatório.' });
    }

    if (!password) {
      return res.status(400).json({ error: 'Senha de acesso é obrigatória.' });
    }

    // Busca o cliente pelo e-mail
    const client = await prisma.cliente.findUnique({
      where: { email: clientEmail }
    });

    if (!client) {
      return res.status(401).json({ error: 'Nenhum cliente cadastrado com este e-mail.' });
    }

    // Validação estrita: se o ID do Cliente foi fornecido, deve bater exatamente com o registro no banco
    if (clientCode && client.codigoCliente.toUpperCase() !== clientCode) {
      return res.status(401).json({
        error: `O ID informado (${clientCode}) não confere com o e-mail cadastrado.`
      });
    }

    // Validação de senha: bate com o hash ou com o próprio código de cliente gerado (ID)
    const isPasswordValid =
      (await verifyPassword(password, client.senhaHash)) ||
      password === client.codigoCliente;

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Senha de acesso incorreta.' });
    }

    const token = signJwt({
      sub: client.id,
      role: 'cliente',
      codigoIdentificador: client.codigoCliente,
      empresaId: client.empresaId
    });

    const state = await buildStateFromDb({
      sub: client.id,
      role: 'cliente',
      empresaId: client.empresaId
    });

    return res.json({ token, state });
  } catch (err) {
    console.error('Erro no login do cliente:', err);
    return res.status(500).json({ error: 'Erro interno ao realizar autenticação.' });
  }
}

export async function loginCompany(req, res) {
  try {
    const { cnpj, em, email, pw, senha } = req.body;
    const password = String(senha || pw || '').trim();
    const rawIdentifier = String(cnpj || email || em || '').trim();
    const digits = onlyDigits(rawIdentifier);
    const clientEmail = rawIdentifier.includes('@') ? rawIdentifier.toLowerCase() : '';

    if (!rawIdentifier) {
      return res.status(400).json({ error: 'Informe o CNPJ ou e-mail cadastrado.' });
    }

    if (!password) {
      return res.status(400).json({ error: 'Senha corporativa é obrigatória.' });
    }

    let company = null;
    if (digits && digits.length === 14) {
      company = await prisma.empresa.findUnique({ where: { cnpj: digits } });
      if (!company) {
        const formatted = `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
        company = await prisma.empresa.findFirst({
          where: { OR: [{ cnpj: digits }, { cnpj: formatted }] }
        });
      }
    } else if (clientEmail) {
      company = await prisma.empresa.findUnique({ where: { email: clientEmail } });
    }

    if (!company) {
      return res.status(401).json({ error: 'Empresa não encontrada com os dados informados.' });
    }

    const isMatch = await verifyPassword(password, company.senhaHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'Senha corporativa incorreta.' });
    }

    const token = signJwt({
      sub: company.id,
      role: 'admin',
      codigoIdentificador: company.cnpj,
      empresaId: company.id
    });

    const state = await buildStateFromDb({
      sub: company.id,
      role: 'admin',
      empresaId: company.id
    });

    return res.json({ token, state });
  } catch (err) {
    console.error('Erro no login da empresa:', err);
    return res.status(500).json({ error: 'Erro interno ao realizar login corporativo.' });
  }
}

export async function registerCompany(req, res) {
  try {
    const { nome, abertura, cnpj, em, pw } = req.body;
    const digits = onlyDigits(cnpj);
    const email = String(em || '').trim().toLowerCase();
    const companyName = String(nome || '').trim();
    const password = String(pw || '');

    if (!companyName || companyName.length < 2) {
      return res.status(400).json({ error: 'Nome da empresa deve conter ao menos 2 caracteres.' });
    }

    if (!email || !/^\S+@\S+\.\S+$/.test(email)) {
      return res.status(400).json({ error: 'E-mail corporativo inválido.' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: 'A senha deve ter no mínimo 6 caracteres.' });
    }

    // 1. Validação obrigatória de CNPJ com cálculo matemático e verificação na BrasilAPI
    const cnpjValidation = await validateCnpj(digits, { checkBrasilApi: true });
    if (!cnpjValidation.valid) {
      return res.status(400).json({ error: cnpjValidation.error || 'CNPJ inválido.' });
    }

    // 2. Unicidade no banco de dados
    const existingCnpj = await prisma.empresa.findFirst({
      where: { OR: [{ cnpj: digits }, { cnpj: cnpj }] }
    });
    if (existingCnpj) {
      return res.status(409).json({ error: 'Já existe uma empresa cadastrada com este CNPJ.' });
    }

    const existingEmail = await prisma.empresa.findUnique({
      where: { email }
    });
    if (existingEmail) {
      return res.status(409).json({ error: 'Já existe uma empresa cadastrada com este e-mail.' });
    }

    const senhaHash = await hashPassword(password);

    const newCompany = await prisma.empresa.create({
      data: {
        nome: companyName,
        cnpj: digits,
        email,
        senhaHash
      }
    });

    // Cria itens iniciais de estoque para a empresa recém-criada
    await prisma.produto.createMany({
      data: [
        { nome: 'Tênis de corrida', cor: 'Verde', tamanho: '41', quantidade: 12, estoqueMinimo: 5, empresaId: newCompany.id },
        { nome: 'Mochila de trilha', cor: 'Preto', tamanho: 'M', quantidade: 3, estoqueMinimo: 5, empresaId: newCompany.id },
        { nome: 'Jaqueta corta-vento', cor: 'Prata', tamanho: 'G', quantidade: 8, estoqueMinimo: 4, empresaId: newCompany.id },
        { nome: 'Boné esportivo', cor: 'Verde', tamanho: 'Único', quantidade: 2, estoqueMinimo: 4, empresaId: newCompany.id }
      ]
    });

    const token = signJwt({
      sub: newCompany.id,
      role: 'admin',
      codigoIdentificador: newCompany.cnpj,
      empresaId: newCompany.id
    });

    const state = await buildStateFromDb({
      sub: newCompany.id,
      role: 'admin',
      empresaId: newCompany.id
    });

    return res.status(201).json({ token, state });
  } catch (err) {
    console.error('Erro no cadastro de empresa:', err);
    return res.status(500).json({ error: 'Não foi possível cadastrar a empresa.' });
  }
}

export async function loginDriver(req, res) {
  try {
    const { em, pw, code, codigoAcesso } = req.body;
    const accessCode = String(code || codigoAcesso || pw || '').trim().toUpperCase();
    const email = String(em || '').trim().toLowerCase();

    if (!accessCode && !email) {
      return res.status(400).json({ error: 'Informe o código de acesso do entregador (ex: ENT-8H2K).' });
    }

    let driver = null;

    // Busca pelo código de acesso (ex: ENT-XXXX)
    if (accessCode.startsWith('ENT-')) {
      driver = await prisma.entregador.findUnique({
        where: { codigoPrefixo: accessCode },
        include: { empresa: true }
      });
    }

    // Se não encontrou ou código não tem prefixo ENT-, busca por email ou itera
    if (!driver && email) {
      driver = await prisma.entregador.findFirst({
        where: {
          OR: [{ telefone: email }]
        },
        include: { empresa: true }
      });
    }

    if (!driver && accessCode) {
      // Busca motorista verificando o hash do código de acesso
      const allDrivers = await prisma.entregador.findMany({ include: { empresa: true } });
      for (const d of allDrivers) {
        if (
          d.codigoPrefixo.toUpperCase() === accessCode ||
          (await verifyPassword(accessCode, d.codigoAcessoHash))
        ) {
          driver = d;
          break;
        }
      }
    }

    if (!driver) {
      return res.status(401).json({ error: 'Código de acesso de entregador não encontrado.' });
    }

    // Valida se o entregador está ativo no sistema
    if (!driver.ativo) {
      return res.status(403).json({
        error: 'Acesso bloqueado: este entregador foi desativado pela distribuidora.'
      });
    }

    const token = signJwt({
      sub: driver.id,
      role: 'entregador',
      codigoIdentificador: driver.codigoPrefixo,
      empresaId: driver.empresaId
    });

    const state = await buildStateFromDb({
      sub: driver.id,
      role: 'entregador',
      empresaId: driver.empresaId
    });

    return res.json({ token, state });
  } catch (err) {
    console.error('Erro no login do entregador:', err);
    return res.status(500).json({ error: 'Erro interno ao autenticar entregador.' });
  }
}

export function logout(req, res) {
  return res.json({ ok: true });
}

export async function getSession(req, res) {
  try {
    const state = await buildStateFromDb(req.user);
    if (!state) {
      return res.status(401).json({ error: 'Sessão inválida.' });
    }
    return res.json({ state });
  } catch (err) {
    console.error('Erro ao recuperar sessão:', err);
    return res.status(500).json({ error: 'Erro ao obter dados de sessão.' });
  }
}

export async function getData(req, res) {
  try {
    const state = await buildStateFromDb(req.user);
    if (!state) {
      return res.status(401).json({ error: 'Sessão inválida.' });
    }
    return res.json({ state });
  } catch (err) {
    console.error('Erro no polling de dados:', err);
    return res.status(500).json({ error: 'Erro ao sincronizar dados.' });
  }
}

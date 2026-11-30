import { prisma } from './prisma.js';
import { hashPassword, encryptSensitive } from './utils/crypto.js';

export async function runSeed() {
  console.log('Iniciando seed do banco de dados (Prisma)...');

  // 1. Empresa: TransLog Piauí
  const companyPasswordHash = await hashPassword('123456');
  const companyCnpj = '12345678000190';

  const empresa = await prisma.empresa.upsert({
    where: { email: 'contato@translog.com.br' },
    update: {},
    create: {
      nome: 'TransLog Piauí',
      cnpj: companyCnpj,
      email: 'contato@translog.com.br',
      senhaHash: companyPasswordHash
    }
  });

  // 2. Clientes: CLI-7K2M (Maria Silva) e CLI-9X4Q (João Souza)
  const client1PasswordHash = await hashPassword('123456');
  const client1 = await prisma.cliente.upsert({
    where: { codigoCliente: 'CLI-7K2M' },
    update: {},
    create: {
      codigoCliente: 'CLI-7K2M',
      nome: 'Maria Silva',
      email: 'maria@email.com',
      senhaHash: client1PasswordHash,
      idCriptografado: encryptSensitive('CLI-7K2M'),
      alertasAtivos: true,
      empresaId: empresa.id
    }
  });

  const client2PasswordHash = await hashPassword('123456');
  const client2 = await prisma.cliente.upsert({
    where: { codigoCliente: 'CLI-9X4Q' },
    update: {},
    create: {
      codigoCliente: 'CLI-9X4Q',
      nome: 'João Souza',
      email: 'joao@email.com',
      senhaHash: client2PasswordHash,
      idCriptografado: encryptSensitive('CLI-9X4Q'),
      alertasAtivos: true,
      empresaId: empresa.id
    }
  });

  // 3. Entregador: ENT-8H2K (Carlos Lima)
  const driverCodeHash = await hashPassword('ENT-8H2K');
  const driver = await prisma.entregador.upsert({
    where: { codigoPrefixo: 'ENT-8H2K' },
    update: {},
    create: {
      codigoPrefixo: 'ENT-8H2K',
      nome: 'Carlos Lima',
      telefone: 'carlos@translog.com.br',
      codigoAcessoHash: driverCodeHash,
      ativo: true,
      empresaId: empresa.id
    }
  });

  // 4. Produtos em estoque
  const produtos = [
    { nome: 'Tênis de corrida', cor: 'Verde', tamanho: '41', quantidade: 12, estoqueMinimo: 5 },
    { nome: 'Mochila de trilha', cor: 'Preto', tamanho: 'M', quantidade: 3, estoqueMinimo: 5 },
    { nome: 'Jaqueta corta-vento', cor: 'Prata', tamanho: 'G', quantidade: 8, estoqueMinimo: 4 },
    { nome: 'Boné esportivo', cor: 'Verde', tamanho: 'Único', quantidade: 2, estoqueMinimo: 4 }
  ];

  const dbProdutos = [];
  for (const p of produtos) {
    let existing = await prisma.produto.findFirst({
      where: { nome: p.nome, empresaId: empresa.id }
    });
    if (!existing) {
      existing = await prisma.produto.create({
        data: { ...p, empresaId: empresa.id }
      });
    }
    dbProdutos.push(existing);
  }

  // 5. Pedidos iniciais (P-1042, P-1043, P-1031, P-1044)
  const pedidosData = [
    {
      codigoPedido: 'P-1042',
      produtoIndex: 0,
      quantidade: 1,
      status: 'A_CAMINHO',
      localAtual: 'Av. Frei Serafim, Centro (Em trânsito)',
      latitude: -5.08551,
      longitude: -42.8055,
      previsaoEntrega: 'Hoje, 16:00',
      clienteId: client1.id,
      entregadorId: driver.id
    },
    {
      codigoPedido: 'P-1043',
      produtoIndex: 1,
      quantidade: 2,
      status: 'EM_PREPARACAO',
      localAtual: 'Centro de distribuição (Teresina - PI)',
      latitude: -5.08921,
      longitude: -42.8016,
      previsaoEntrega: 'Amanhã, 14:00',
      clienteId: client1.id,
      entregadorId: driver.id
    },
    {
      codigoPedido: 'P-1031',
      produtoIndex: 2,
      quantidade: 1,
      status: 'ENTREGUE',
      localAtual: 'Endereço de entrega do cliente',
      latitude: -5.08012,
      longitude: -42.8123,
      previsaoEntrega: 'Entregue com sucesso',
      clienteId: client1.id,
      entregadorId: driver.id
    },
    {
      codigoPedido: 'P-1044',
      produtoIndex: 3,
      quantidade: 3,
      status: 'A_CAMINHO',
      localAtual: 'Av. Frei Serafim, Centro (Em trânsito)',
      latitude: -5.08551,
      longitude: -42.8055,
      previsaoEntrega: 'Hoje, 17:30',
      clienteId: client2.id,
      entregadorId: driver.id
    }
  ];

  for (const p of pedidosData) {
    const existing = await prisma.pedido.findUnique({
      where: { codigoPedido: p.codigoPedido }
    });
    if (!existing) {
      const created = await prisma.pedido.create({
        data: {
          codigoPedido: p.codigoPedido,
          produtoId: dbProdutos[p.produtoIndex].id,
          quantidade: p.quantidade,
          status: p.status,
          localAtual: p.localAtual,
          latitude: p.latitude,
          longitude: p.longitude,
          previsaoEntrega: p.previsaoEntrega,
          clienteId: p.clienteId,
          empresaId: empresa.id,
          entregadorId: p.entregadorId
        }
      });

      await prisma.historicoEntrega.create({
        data: {
          pedidoId: created.id,
          status: p.status,
          localizacao: p.localAtual,
          observacao: 'Registro inicial de rota.',
          autorTipo: 'SISTEMA'
        }
      });
    }
  }

  // 6. Mensagens iniciais
  const existingMsgs = await prisma.mensagem.count({ where: { empresaId: empresa.id } });
  if (existingMsgs === 0) {
    await prisma.mensagem.createMany({
      data: [
        {
          remetenteTipo: 'EMPRESA',
          conteudo: 'Olá! Seu pedido P-1042 saiu para entrega e deve chegar hoje.',
          clienteId: client1.id,
          empresaId: empresa.id
        },
        {
          remetenteTipo: 'CLIENTE',
          conteudo: 'Bom dia! Posso acompanhar a rota em tempo real pelo mapa?',
          clienteId: client1.id,
          empresaId: empresa.id
        },
        {
          remetenteTipo: 'ENTREGADOR',
          conteudo: 'Olá! Sou o Carlos, entregador do seu pedido P-1042. Estou a caminho!',
          clienteId: client1.id,
          empresaId: empresa.id,
          pedidoCodigo: 'P-1042'
        }
      ]
    });
  }

  console.log('\n======================================================');
  console.log('✔ SEED DO BANCO DE DADOS CONCLUÍDO COM SUCESSO');
  console.log('======================================================');
  console.log('Credenciais para teste no sistema:');
  console.log('1. DISTRIBUIDORA / ADMIN:');
  console.log('   - CNPJ: 12.345.678/0001-90 (ou 12345678000190)');
  console.log('   - E-mail: contato@translog.com.br');
  console.log('   - Senha: 123456\n');
  console.log('2. CLIENTE:');
  console.log('   - E-mail: maria@email.com');
  console.log('   - ID do Cliente: CLI-7K2M');
  console.log('   - Senha: 123456 (ou CLI-7K2M)\n');
  console.log('3. ENTREGADOR:');
  console.log('   - Código de Acesso: ENT-8H2K\n');
  console.log('======================================================\n');
}

// Executa diretamente se chamado via node
if (process.argv[1]?.endsWith('seed.js')) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

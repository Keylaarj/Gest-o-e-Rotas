import { prisma } from '../prisma.js';
import { buildStateFromDb } from '../services/stateService.js';

export async function updateStock(req, res) {
  try {
    const id = Number(req.params.id);
    const { nome, cor, tam, q, min, imagemUrl, image } = req.body;
    const empresaId = req.user.empresaId || req.user.id;

    let product = await prisma.produto.findFirst({
      where: { id, empresaId }
    });

    if (!product) {
      // Se não encontrou pelo ID e é uma nova criação via stockController
      product = await prisma.produto.create({
        data: {
          nome: nome || 'Novo produto',
          cor: cor || 'Padrão',
          tamanho: tam || 'Único',
          quantidade: q !== undefined ? Number(q) : 10,
          estoqueMinimo: min !== undefined ? Number(min) : 5,
          imagemUrl: imagemUrl || image || null,
          empresaId
        }
      });
    } else {
      product = await prisma.produto.update({
        where: { id: product.id },
        data: {
          ...(nome && { nome }),
          ...(cor && { cor }),
          ...(tam && { tamanho: tam }),
          ...(q !== undefined && { quantidade: Number(q) }),
          ...(min !== undefined && { estoqueMinimo: Number(min) }),
          ...(imagemUrl !== undefined && { imagemUrl }),
          ...(image !== undefined && { imagemUrl: image })
        }
      });
    }

    const state = await buildStateFromDb(req.user);
    return res.json({ ok: true, product, state });
  } catch (err) {
    console.error('Erro ao atualizar produto do estoque:', err);
    return res.status(500).json({ error: 'Não foi possível atualizar o estoque.' });
  }
}

export async function restockStock(req, res) {
  try {
    const id = Number(req.params.id);
    const empresaId = req.user.empresaId || req.user.id;

    const product = await prisma.produto.findFirst({
      where: { id, empresaId }
    });

    if (!product) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }

    await prisma.produto.update({
      where: { id: product.id },
      data: { quantidade: product.quantidade + 10 }
    });

    const state = await buildStateFromDb(req.user);
    return res.json({ ok: true, state });
  } catch (err) {
    console.error('Erro ao reabastecer estoque:', err);
    return res.status(500).json({ error: 'Não foi possível reabastecer o item.' });
  }
}

export async function deleteStock(req, res) {
  try {
    const id = Number(req.params.id);
    const empresaId = req.user.empresaId || req.user.id;

    const product = await prisma.produto.findFirst({
      where: { id, empresaId }
    });

    if (!product) {
      return res.status(404).json({ error: 'Produto não encontrado.' });
    }

    // Verifica se há pedidos atrelados ao produto
    const pedidosCount = await prisma.pedido.count({
      where: { produtoId: product.id }
    });

    if (pedidosCount > 0) {
      // Zera o estoque para desativar sem quebrar histórico relacional
      await prisma.produto.update({
        where: { id: product.id },
        data: { quantidade: 0 }
      });
    } else {
      await prisma.produto.delete({
        where: { id: product.id }
      });
    }

    const state = await buildStateFromDb(req.user);
    return res.json({ ok: true, state });
  } catch (err) {
    console.error('Erro ao excluir item do estoque:', err);
    return res.status(500).json({ error: 'Não foi possível excluir o produto.' });
  }
}

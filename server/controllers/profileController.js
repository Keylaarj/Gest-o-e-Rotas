import { prisma } from '../prisma.js';
import { buildStateFromDb } from '../services/stateService.js';

export async function updateAlerts(req, res) {
  try {
    const { alerts } = req.body;
    const value = Boolean(alerts);
    const role = req.user.role;

    if (role === 'cliente') {
      await prisma.cliente.update({
        where: { id: req.user.id },
        data: { alertasAtivos: value }
      });
    }

    const state = await buildStateFromDb(req.user);
    return res.json({ ok: true, state });
  } catch (err) {
    console.error('Erro ao atualizar alertas:', err);
    return res.status(500).json({ error: 'Não foi possível salvar as preferências de alerta.' });
  }
}

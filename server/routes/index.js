import { Router } from 'express';
import { autenticarJWT, autorizarPerfil } from '../middlewares/auth.js';
import {
  loginClient,
  loginCompany,
  registerCompany,
  loginDriver,
  logout,
  getSession,
  getData
} from '../controllers/authController.js';
import { createClient } from '../controllers/clientController.js';
import { createDriver, toggleDriverStatus } from '../controllers/driverController.js';
import { createOrder, updateOrderStatus } from '../controllers/orderController.js';
import { updateStock, restockStock, deleteStock } from '../controllers/stockController.js';
import { sendMessage } from '../controllers/chatController.js';
import { updateAlerts } from '../controllers/profileController.js';

const router = Router();

// Health Check
router.get('/health', (req, res) => {
  res.json({ ok: true, status: 'operational', timestamp: new Date().toISOString() });
});

// Autenticação pública
router.post('/auth/login/client', loginClient);
router.post('/auth/login/company', loginCompany);
router.post('/auth/register/company', registerCompany);
router.post('/auth/login/driver', loginDriver);
router.post('/auth/logout', logout);

// Rotas protegidas por JWT
router.use(autenticarJWT);

// Sessão e sincronização
router.get('/session', getSession);
router.get('/data', getData);

// Gestão de Clientes (Apenas Distribuidora / Admin)
router.post('/clients', autorizarPerfil('admin'), createClient);

// Gestão de Entregadores (Apenas Distribuidora / Admin)
router.post('/drivers', autorizarPerfil('admin'), createDriver);
router.patch('/drivers/:id/toggle', autorizarPerfil('admin'), toggleDriverStatus);

// Gestão de Pedidos
router.post('/orders', autorizarPerfil('admin'), createOrder);
router.patch('/orders/:id/status', autorizarPerfil('admin', 'entregador'), updateOrderStatus);

// Gestão de Estoque (Apenas Distribuidora / Admin)
router.patch('/stock/:id', autorizarPerfil('admin'), updateStock);
router.post('/stock/:id/restock', autorizarPerfil('admin'), restockStock);
router.delete('/stock/:id', autorizarPerfil('admin'), deleteStock);

// Mensagens / Chat
router.post('/chats/messages', sendMessage);

// Perfil e Preferências
router.patch('/profile/alerts', updateAlerts);

export default router;

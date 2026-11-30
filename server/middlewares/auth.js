import { extractBearerToken, verifyJwt } from '../utils/crypto.js';

export function autenticarJWT(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({ error: 'Token de autenticação não fornecido ou inválido.' });
  }

  const payload = verifyJwt(token);
  if (!payload || !payload.sub) {
    return res.status(401).json({ error: 'Sessão expirada ou token inválido. Faça login novamente.' });
  }

  req.user = {
    sub: payload.sub,
    id: payload.sub,
    role: String(payload.role || '').toLowerCase(), // 'cliente', 'admin', 'entregador'
    rawRole: payload.role,
    codigoIdentificador: payload.codigoIdentificador,
    empresaId: payload.empresaId
  };

  next();
}

export function autorizarPerfil(...allowedRoles) {
  const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase());

  return (req, res, next) => {
    if (!req.user || !req.user.role) {
      return res.status(401).json({ error: 'Usuário não autenticado.' });
    }

    // Aceita 'admin' e 'empresa' como equivalentes para perfil corporativo
    const userRole = req.user.role === 'empresa' ? 'admin' : req.user.role;
    const isAllowed = normalizedAllowed.some(
      (r) => r === userRole || (r === 'empresa' && userRole === 'admin')
    );

    if (!isAllowed) {
      return res.status(403).json({
        error: `Acesso negado: seu perfil (${req.user.role}) não possui permissão para esta rota.`
      });
    }

    next();
  };
}

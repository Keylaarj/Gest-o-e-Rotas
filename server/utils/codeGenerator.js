import { randomInt } from 'node:crypto';

// Caracteres legíveis sem ambiguidade visual (sem 0/O, 1/I)
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateRandomCode(prefix, length = 4) {
  let code = `${prefix}-`;
  for (let i = 0; i < length; i++) {
    code += CODE_CHARS[randomInt(CODE_CHARS.length)];
  }
  return code;
}

export async function generateUniqueCode(prefix, isTakenFn, length = 4, maxRetries = 20) {
  for (let i = 0; i < maxRetries; i++) {
    const code = generateRandomCode(prefix, length);
    const taken = await isTakenFn(code);
    if (!taken) return code;
  }
  // Se atingir retries, adiciona um dígito extra
  return generateRandomCode(prefix, length + 1);
}

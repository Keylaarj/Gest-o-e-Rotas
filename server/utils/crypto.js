import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'gestao-rotas-fallback-secret-key-32chars';
const ENCRYPTION_KEY_HEX =
  process.env.ENCRYPTION_KEY ||
  '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

// Ensure 32 bytes buffer for AES-256-GCM
const encryptionKeyBuffer = Buffer.from(
  ENCRYPTION_KEY_HEX.padEnd(64, '0').slice(0, 64),
  'hex'
);

/* ==========================================================================
   PASSWORD & SENSITIVE CODE HASHING (BCRYPT)
   ========================================================================== */

export async function hashPassword(plainText) {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(String(plainText), salt);
}

export async function verifyPassword(plainText, hash) {
  if (!plainText || !hash) return false;
  return bcrypt.compare(String(plainText), hash);
}

/* ==========================================================================
   SYMMETRIC ENCRYPTION (AES-256-GCM)
   ========================================================================== */

/**
 * Encrypts a string using AES-256-GCM.
 * Output format: "iv:authTag:encryptedHex"
 */
export function encryptSensitive(text) {
  if (!text) return '';
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', encryptionKeyBuffer, iv);

  let encrypted = cipher.update(String(text), 'utf8', 'hex');
  encrypted += cipher.final('hex');

  const authTag = cipher.getAuthTag().toString('hex');
  return `${iv.toString('hex')}:${authTag}:${encrypted}`;
}

/**
 * Decrypts an AES-256-GCM string in "iv:authTag:encryptedHex" format.
 */
export function decryptSensitive(payload) {
  if (!payload || !payload.includes(':')) return '';
  try {
    const [ivHex, authTagHex, encryptedHex] = payload.split(':');
    const iv = Buffer.from(ivHex, 'hex');
    const authTag = Buffer.from(authTagHex, 'hex');

    const decipher = crypto.createDecipheriv('aes-256-gcm', encryptionKeyBuffer, iv);
    decipher.setAuthTag(authTag);

    let decrypted = decipher.update(encryptedHex, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    console.error('Falha ao decifrar dado sensível:', err.message);
    return '';
  }
}

/* ==========================================================================
   JSON WEB TOKEN (JWT)
   ========================================================================== */

export function signJwt(payload, expiresIn = '7d') {
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

export function verifyJwt(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  const [type, token] = header.split(' ');
  return type === 'Bearer' && token ? token : null;
}

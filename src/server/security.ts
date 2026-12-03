/**
 * Cryptographic authentication, HMAC session token management, and sliding-window
 * rate limiting utilities for Renesh Computer.
 */
import crypto from 'node:crypto';
import type { Request, Response, NextFunction } from 'express';

const SCRYPT_KEYLEN = 64;
const SCRYPT_PARAMS = { N: 16384, r: 8, p: 1 };
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

/**
 * In-memory ephemeral signing secret fallback when SESSION_SECRET is not provided.
 */
const DEFAULT_SIGNING_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

export interface SessionClaims {
  sub: string;
  email: string;
  jti: string;
  iat: number;
  exp: number;
}

/**
 * Hashes a plaintext password using scrypt with a unique 16-byte salt.
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Verifies a plaintext password against a stored scrypt hash using constant-time comparison.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) {
    return false;
  }
  try {
    const derived = crypto.scryptSync(password, salt, SCRYPT_KEYLEN, SCRYPT_PARAMS);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) {
      return false;
    }
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

/**
 * Compares an environment-configured passcode using SHA-256 digest timing-safe equality
 * so secret length is not leaked through comparison timing.
 */
export function verifyEnvPasscode(provided: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(provided).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

/**
 * Creates a self-contained HMAC-SHA256 Bearer token manager with server-side revocation support.
 */
export function createTokenManager(secret: string = DEFAULT_SIGNING_SECRET) {
  const revokedJtis = new Set<string>();

  function sign(subject: string, email: string): { token: string; expiresAt: string } {
    const now = Math.floor(Date.now() / 1000);
    const claims: SessionClaims = {
      sub: subject,
      email,
      jti: crypto.randomBytes(16).toString('hex'),
      iat: now,
      exp: now + SESSION_TTL_SECONDS,
    };
    const encodedPayload = Buffer.from(JSON.stringify(claims), 'utf8').toString('base64url');
    const signature = crypto
      .createHmac('sha256', secret)
      .update(encodedPayload)
      .digest('base64url');
    return {
      token: `${encodedPayload}.${signature}`,
      expiresAt: new Date(claims.exp * 1000).toISOString(),
    };
  }

  function verify(token: string): SessionClaims | null {
    const parts = token.split('.');
    if (parts.length !== 2) {
      return null;
    }
    const [encodedPayload, providedSig] = parts;
    if (!encodedPayload || !providedSig) {
      return null;
    }
    const expectedSig = crypto
      .createHmac('sha256', secret)
      .update(encodedPayload)
      .digest('base64url');

    const providedBuf = Buffer.from(providedSig, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (providedBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(providedBuf, expectedBuf)) {
      return null;
    }

    try {
      const claims = JSON.parse(Buffer.from(encodedPayload, 'base64url').toString('utf8')) as SessionClaims;
      const now = Math.floor(Date.now() / 1000);
      if (!claims.exp || claims.exp <= now) {
        return null;
      }
      if (!claims.jti || revokedJtis.has(claims.jti)) {
        return null;
      }
      return claims;
    } catch {
      return null;
    }
  }

  function revoke(token: string): void {
    const claims = verify(token);
    if (claims?.jti) {
      revokedJtis.add(claims.jti);
    }
  }

  return { sign, verify, revoke };
}

/**
 * Creates a lightweight sliding-window rate limiter middleware to protect login and
 * verification endpoints against automated abuse.
 */
export function createRateLimiter(options: { windowMs: number; maxRequests: number }) {
  const hits = new Map<string, number[]>();

  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const timestamps = (hits.get(key) || []).filter((ts) => ts > cutoff);

    if (timestamps.length >= options.maxRequests) {
      res.status(429).json({
        error: 'Too many requests. Please wait briefly before trying again.',
      });
      return;
    }

    timestamps.push(now);
    hits.set(key, timestamps);
    next();
  };
}

/**
 * Extracts a Bearer token from the Authorization header.
 */
export function extractBearerToken(headerValue?: string): string | null {
  if (!headerValue || !headerValue.startsWith('Bearer ')) {
    return null;
  }
  const token = headerValue.slice('Bearer '.length).trim();
  return token.length > 0 ? token : null;
}

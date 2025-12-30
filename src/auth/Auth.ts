import jwt from 'jsonwebtoken';

const SECRET = process.env.JWT_SECRET || 'dev-secret';
const EXP = '6h';

export function signToken(payload: object) {
  return jwt.sign(payload, SECRET, { expiresIn: EXP });
}

export function verifyToken(token: string) {
  try {
    const decoded = jwt.verify(token, SECRET);
    return { ok: true, payload: decoded };
  } catch (e: any) {
    return { ok: false, error: e.message };
  }
}

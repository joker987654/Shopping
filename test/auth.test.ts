import { describe, it, expect } from 'vitest';
import { signToken, verifyToken } from '../src/auth/Auth';

describe('Auth', () => {
  it('signs and verifies token', () => {
    const token = signToken({ id: 'u1', username: 'alice' });
    const r = verifyToken(token);
    expect(r.ok).toBe(true);
    // @ts-ignore
    expect((r.payload as any).username).toBe('alice');
  });
});

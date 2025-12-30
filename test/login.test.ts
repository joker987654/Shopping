import { describe, it, expect } from 'vitest';
import { UsersRepository } from '../src/repository/UsersRepository';
import request from 'supertest';
import appServer from '../src/testServer';

const server = appServer();

describe('Login', () => {
  it('rejects invalid credentials', async () => {
    const res = await request(server).post('/api/login').send({ username: 'alice', password: 'wrong' });
    expect(res.status).toBe(401);
  });
});

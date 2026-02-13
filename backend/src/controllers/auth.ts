import type { FastifyRequest, FastifyReply } from 'fastify';
import { findUserByUsernameOrEmail, verifyPassword, signToken } from '../services/auth.js';

export const authController = {
  async login(
    request: FastifyRequest<{ Body: { username: string; password: string } }>,
    reply: FastifyReply
  ) {
    const { username, password } = request.body;
    const user = await findUserByUsernameOrEmail(request.server.prisma, username);
    if (!user) {
      return reply.status(401).send({ message: 'Invalid credentials' });
    }
    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return reply.status(401).send({ message: 'Invalid credentials' });
    }
    const accessToken = signToken({ email: user.email, sub: user.id });
    return reply.send({ accessToken });
  },
};

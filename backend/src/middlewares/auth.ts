import type { FastifyRequest, FastifyReply } from 'fastify';
import { verifyToken } from '../services/auth.js';

export async function authMiddleware(request: FastifyRequest, reply: FastifyReply) {
  const authHeader = request.headers.authorization;
  if (!authHeader?.startsWith('Bearer ')) {
    return reply.status(401).send({ message: 'Missing or invalid Authorization header' });
  }
  const token = authHeader.slice(7);
  try {
    const payload = verifyToken(token);
    const user = await request.server.prisma.user.findUnique({
      where: { email: payload.email },
    });
    if (!user) {
      return reply.status(401).send({ message: 'User not found' });
    }
    request.user = user;
  } catch {
    return reply.status(401).send({ message: 'Invalid or expired token' });
  }
}

import type { FastifyPluginAsync } from 'fastify';
import { authController } from '../controllers/auth.js';
import { authBodySchema } from '../schemas/auth.js';

export const authRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post<{
    Body: { username: string; password: string };
  }>('/', {
    schema: {
      description: 'Authentification par username ou email. Retourne un JWT.',
      body: authBodySchema,
      response: {
        200: {
          type: 'object',
          properties: { accessToken: { type: 'string' } },
          required: ['accessToken'],
        },
        401: { type: 'object', properties: { message: { type: 'string' } } },
      },
    },
  }, authController.login);
};

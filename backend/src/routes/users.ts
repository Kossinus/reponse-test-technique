import type { FastifyPluginAsync } from 'fastify';
import { usersController } from '../controllers/users.js';
import { authMiddleware } from '../middlewares/auth.js';
import { generateQuerySchema, generatedUserResponseSchema, batchResponseSchema, userProfileSchema } from '../schemas/users.js';

export const usersRoutes: FastifyPluginAsync = async (fastify) => {
  // GET /api/users/generate - pas d'auth
  fastify.get<{ Querystring: { count?: string } }>('/generate', {
    schema: {
      description: 'Génère un fichier JSON d\'utilisateurs fictifs (téléchargement).',
      querystring: generateQuerySchema,
      response: { 200: { type: 'array', items: generatedUserResponseSchema } },
    },
  }, usersController.generate);

  // POST /api/users/batch - pas d'auth
  fastify.post('/batch', {
    schema: {
      description: 'Import en base d\'un fichier JSON (multipart, champ "file").',
      response: {
        200: batchResponseSchema,
        400: { type: 'object', properties: { message: { type: 'string' } } },
      },
    },
  }, usersController.batchImport);

  // Routes protégées (hook appliqué uniquement à ce sous-contexte)
  fastify.register(async (protectedRoutes) => {
    protectedRoutes.addHook('preHandler', authMiddleware);
    protectedRoutes.get('/me', {
      schema: {
        description: 'Profil de l\'utilisateur connecté (JWT requis).',
        security: [{ bearerAuth: [] }],
        response: {
          200: userProfileSchema,
          401: { type: 'object', properties: { message: { type: 'string' } } },
        },
      },
    }, usersController.me);
    protectedRoutes.get<{ Params: { username: string } }>('/:username', {
      schema: {
        description: 'Profil par username. Admin: tous; User: uniquement soi-même.',
        security: [{ bearerAuth: [] }],
        params: { type: 'object', required: ['username'], properties: { username: { type: 'string' } } },
        response: {
          200: userProfileSchema,
          401: { type: 'object', properties: { message: { type: 'string' } } },
          403: { type: 'object', properties: { message: { type: 'string' } } },
          404: { type: 'object', properties: { message: { type: 'string' } } },
        },
      },
    }, usersController.getByUsername);
  });
};

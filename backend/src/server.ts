import 'dotenv/config';
import Fastify from 'fastify';
import multipart from '@fastify/multipart';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import { config } from './config/env.js';
import { swaggerOptions, swaggerUiOptions } from './config/swagger.js';
import { prismaPlugin } from './plugins/prisma.js';
import { authRoutes } from './routes/auth.js';
import { usersRoutes } from './routes/users.js';

const server = Fastify({ logger: true });

// Plugins
await server.register(prismaPlugin);
await server.register(multipart, { limits: { fileSize: 10 * 1024 * 1024 } }); // 10 MB
await server.register(swagger, swaggerOptions);
await server.register(swaggerUi, swaggerUiOptions);

// Routes
await server.register(authRoutes, { prefix: '/api/auth' });
await server.register(usersRoutes, { prefix: '/api/users' });

// Racine et point d'entrée API
server.get('/', async () => ({
  message: 'Backend Users API',
  docs: '/api-docs',
  health: '/health',
  api: { auth: '/api/auth', users: '/api/users' },
}));
server.get('/api', async () => ({
  message: 'Backend Users API',
  docs: '/api-docs',
  endpoints: { auth: '/api/auth', users: '/api/users' },
}));
// Redirection courante : /api/docs → /api-docs
server.get('/api/docs', async (_, reply) => reply.redirect(302, '/api-docs'));

// Health check
server.get('/health', async () => ({ status: 'ok' }));

// Gestion d'erreurs globale
server.setErrorHandler((err, request, reply) => {
  request.log.error(err);
  const statusCode = (err as { statusCode?: number }).statusCode ?? 500;
  reply.status(statusCode).send({
    message: statusCode === 500 ? 'Internal server error' : (err as Error).message,
  });
});

const start = async () => {
  try {
    await server.listen({ port: config.port, host: '0.0.0.0' });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();

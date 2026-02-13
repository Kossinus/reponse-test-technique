export const swaggerOptions = {
  openapi: {
    openapi: '3.1.0',
    info: {
      title: 'Backend Users API',
      description: 'API de génération, import et gestion d\'utilisateurs avec authentification JWT',
      version: '1.0.0',
    },
    servers: [{ url: 'http://localhost:9090', description: 'Development' }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
};

export const swaggerUiOptions = {
  routePrefix: '/api-docs',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: true,
  },
};

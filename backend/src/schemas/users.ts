export const generateQuerySchema = {
  type: 'object',
  properties: {
    count: {
      type: 'string',
      pattern: '^[0-9]+$',
      default: '10',
    },
  },
} as const;

/** Schéma d’un utilisateur généré (réponse GET /api/users/generate). Toutes les propriétés doivent être déclarées pour que la sérialisation Fastify ne produise pas des {}. */
export const generatedUserResponseSchema = {
  type: 'object',
  properties: {
    firstName: { type: 'string' },
    lastName: { type: 'string' },
    birthDate: { type: 'string', format: 'date' },
    city: { type: 'string' },
    country: { type: 'string' },
    avatar: { type: 'string' },
    company: { type: 'string' },
    jobPosition: { type: 'string' },
    mobile: { type: 'string' },
    username: { type: 'string' },
    email: { type: 'string' },
    password: { type: 'string' },
    role: { type: 'string', enum: ['admin', 'user'] },
  },
} as const;

export const batchResponseSchema = {
  type: 'object',
  required: ['total', 'imported', 'notImported'],
  properties: {
    total: { type: 'number' },
    imported: { type: 'number' },
    notImported: { type: 'number' },
  },
} as const;

export const userProfileSchema = {
  type: 'object',
  properties: {
    id: { type: 'string' },
    firstName: { type: 'string' },
    lastName: { type: 'string' },
    birthDate: { type: 'string', format: 'date-time' },
    city: { type: 'string' },
    country: { type: 'string' },
    avatar: { type: ['string', 'null'] },
    company: { type: ['string', 'null'] },
    jobPosition: { type: ['string', 'null'] },
    mobile: { type: ['string', 'null'] },
    username: { type: 'string' },
    email: { type: 'string' },
    role: { type: 'string', enum: ['admin', 'user'] },
  },
} as const;

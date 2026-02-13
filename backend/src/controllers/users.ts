import type { FastifyRequest, FastifyReply } from 'fastify';
import { generateUsers } from '../services/userGenerator.js';
import { importUsers } from '../services/batchImport.js';

function toProfile(user: {
  id: string;
  firstName: string;
  lastName: string;
  birthDate: Date;
  city: string;
  country: string;
  avatar: string | null;
  company: string | null;
  jobPosition: string | null;
  mobile: string | null;
  username: string;
  email: string;
  role: string;
}) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    birthDate: user.birthDate.toISOString(),
    city: user.city,
    country: user.country,
    avatar: user.avatar,
    company: user.company,
    jobPosition: user.jobPosition,
    mobile: user.mobile,
    username: user.username,
    email: user.email,
    role: user.role,
  };
}

export const usersController = {
  async generate(
    request: FastifyRequest<{ Querystring: { count?: string } }>,
    reply: FastifyReply
  ) {
    const count = Math.min(Math.max(Number(request.query.count) || 10, 1), 100);
    const users = generateUsers(count);
    return reply
      .header('Content-Type', 'application/json')
      .header('Content-Disposition', 'attachment; filename="users.json"')
      .send(users);
  },

  async batchImport(request: FastifyRequest, reply: FastifyReply) {
    const data = await request.file();
    if (!data) {
      return reply.status(400).send({ message: 'Missing file in field "file"' });
    }
    const buffer = await data.toBuffer();
    let records: unknown[];
    try {
      records = JSON.parse(buffer.toString('utf8'));
    } catch {
      return reply.status(400).send({ message: 'Invalid JSON file' });
    }
    if (!Array.isArray(records)) {
      return reply.status(400).send({ message: 'JSON must be an array of users' });
    }
    const normalized = records.map((r: Record<string, unknown>) => ({
      firstName: String(r.firstName ?? ''),
      lastName: String(r.lastName ?? ''),
      birthDate: typeof r.birthDate === 'string' ? r.birthDate : new Date().toISOString().split('T')[0],
      city: String(r.city ?? ''),
      country: String(r.country ?? ''),
      avatar: r.avatar ? String(r.avatar) : '',
      company: r.company ? String(r.company) : '',
      jobPosition: r.jobPosition ? String(r.jobPosition) : '',
      mobile: r.mobile ? String(r.mobile) : '',
      username: String(r.username ?? ''),
      email: String(r.email ?? ''),
      password: String(r.password ?? ''),
      role: (r.role === 'admin' ? 'admin' : 'user') as 'admin' | 'user',
    }));
    const result = await importUsers(request.server.prisma, normalized);
    return reply.send(result);
  },

  async me(request: FastifyRequest, reply: FastifyReply) {
    if (!request.user) {
      return reply.status(401).send({ message: 'Unauthorized' });
    }
    return reply.send(toProfile(request.user));
  },

  async getByUsername(
    request: FastifyRequest<{ Params: { username: string } }>,
    reply: FastifyReply
  ) {
    const user = request.user!;
    const { username } = request.params;
    if (user.role !== 'admin' && user.username !== username) {
      return reply.status(403).send({ message: 'Forbidden' });
    }
    const target = await request.server.prisma.user.findUnique({
      where: { username },
    });
    if (!target) {
      return reply.status(404).send({ message: 'User not found' });
    }
    return reply.send(toProfile(target));
  },
};

import { generateUsers } from '../userGenerator.js';

describe('userGenerator', () => {
  it('returns the requested number of users', () => {
    const users = generateUsers(5);
    expect(users).toHaveLength(5);
  });

  it('each user has required fields and role is admin or user', () => {
    const users = generateUsers(3);
    for (const u of users) {
      expect(u).toMatchObject({
        firstName: expect.any(String),
        lastName: expect.any(String),
        birthDate: expect.any(String),
        city: expect.any(String),
        country: expect.any(String),
        username: expect.any(String),
        email: expect.any(String),
        password: expect.any(String),
      });
      expect(['admin', 'user']).toContain(u.role);
      expect(u.password.length).toBeGreaterThanOrEqual(6);
      expect(u.password.length).toBeLessThanOrEqual(10);
    }
  });

  it('does not generate duplicate email or username', () => {
    const users = generateUsers(20);
    const emails = new Set(users.map((u) => u.email));
    const usernames = new Set(users.map((u) => u.username));
    expect(emails.size).toBe(20);
    expect(usernames.size).toBe(20);
  });
});

import { faker } from '@faker-js/faker';

export type GeneratedUser = {
  firstName: string;
  lastName: string;
  birthDate: string;
  city: string;
  country: string;
  avatar: string;
  company: string;
  jobPosition: string;
  mobile: string;
  username: string;
  email: string;
  password: string;
  role: 'admin' | 'user';
};

const ROLES: ['admin', 'user'] = ['admin', 'user'];

function randomPassword(min = 6, max = 10): string {
  const length = faker.number.int({ min, max });
  const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  return Array.from({ length }, () => chars[faker.number.int({ min: 0, max: chars.length - 1 })]).join('');
}

export function generateUsers(count: number): GeneratedUser[] {
  const users: GeneratedUser[] = [];
  const usedEmails = new Set<string>();
  const usedUsernames = new Set<string>();

  for (let i = 0; i < count; i++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    let email = faker.internet.email({ firstName, lastName }).toLowerCase();
    let username = faker.internet.username({ firstName, lastName }).toLowerCase().replace(/[^a-z0-9_]/g, '_');

    while (usedEmails.has(email)) {
      email = faker.internet.email().toLowerCase();
    }
    while (usedUsernames.has(username)) {
      username = faker.internet.username().toLowerCase().replace(/[^a-z0-9_]/g, '_');
    }
    usedEmails.add(email);
    usedUsernames.add(username);

    users.push({
      firstName,
      lastName,
      birthDate: faker.date.birthdate({ min: 18, max: 80, mode: 'age' }).toISOString().split('T')[0],
      city: faker.location.city(),
      country: faker.location.countryCode('alpha-2'),
      avatar: faker.image.avatar(),
      company: faker.company.name(),
      jobPosition: faker.person.jobTitle(),
      mobile: faker.phone.number(),
      username,
      email,
      password: randomPassword(6, 10),
      role: faker.helpers.arrayElement(ROLES),
    });
  }

  return users;
}

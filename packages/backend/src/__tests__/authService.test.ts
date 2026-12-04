// packages/backend/src/__tests__/authService.test.ts
import { authService } from '../services/authService';
import bcrypt from 'bcryptjs';

// Mock prisma
jest.mock('../lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

import { prisma } from '../lib/prisma';

const mockUserId = '550e8400-e29b-41d4-a716-446655440000';
const mockUser = {
  id: mockUserId,
  email: 'maria@example.com',
  name: 'Maria Thompson',
  phone: '+1-242-555-0123',
  whatsappPref: true,
  role: 'farmer',
  passwordHash: '$2a$10$hashedpassword',
  createdAt: new Date(),
};

beforeEach(() => {
  jest.clearAllMocks();
});

describe('authService.register', () => {
  it('should create a new user and hash the password', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
    (prisma.user.create as jest.Mock).mockResolvedValue(mockUser);

    const result = await authService.register({
      name: 'Maria Thompson',
      email: 'maria@example.com',
      phone: '+1-242-555-0123',
      whatsapp_pref: true,
      password: 'SecurePass123!',
      role: 'farmer',
    });

    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: 'maria@example.com',
          name: 'Maria Thompson',
          role: 'farmer',
        }),
      })
    );
    expect(result.id).toBe(mockUserId);
    expect(result.email).toBe('maria@example.com');
  });

  it('should reject duplicate email', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

    await expect(
      authService.register({
        name: 'Maria',
        email: 'maria@example.com',
        password: 'SecurePass123!',
      })
    ).rejects.toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });
  });
});

describe('authService.login', () => {
  it('should return user data when credentials are valid', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);

    const result = await authService.login('maria@example.com', 'SecurePass123!');

    expect(result).toEqual({
      id: mockUserId,
      email: 'maria@example.com',
      name: 'Maria Thompson',
      role: 'farmer',
    });
  });

  it('should reject wrong password', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
    jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

    await expect(
      authService.login('maria@example.com', 'wrongpassword')
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED', statusCode: 401 });
  });

  it('should reject unknown user', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(
      authService.login('nonexistent@example.com', 'password')
    ).rejects.toMatchObject({ code: 'UNAUTHORIZED', statusCode: 401 });
  });
});

describe('authService.getMe', () => {
  it('should return user profile without password hash', async () => {
    const { passwordHash, ...userWithoutPassword } = mockUser;
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(userWithoutPassword);

    const result = await authService.getMe(mockUserId);

    expect(result).toEqual(userWithoutPassword);
    expect(result.passwordHash).toBeUndefined();
  });

  it('should throw NOT_FOUND when user does not exist', async () => {
    (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

    await expect(authService.getMe('nonexistent-id')).rejects.toMatchObject({
      code: 'NOT_FOUND',
      statusCode: 404,
    });
  });
});

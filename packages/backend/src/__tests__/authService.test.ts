// packages/backend/src/__tests__/authService.test.ts
import { authService } from '../services/authService';
import { prisma } from '../lib/prisma';
import bcrypt from 'bcryptjs';
import {
  signAccessToken,
  signRefreshToken,
  setAuthCookies,
  clearAuthCookies,
  verifyRefreshToken,
} from '../lib/auth';

jest.mock('../lib/prisma', () => ({
  prisma: {
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
  },
}));

jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

jest.mock('../lib/auth', () => ({
  signAccessToken: jest.fn(),
  signRefreshToken: jest.fn(),
  setAuthCookies: jest.fn(),
  clearAuthCookies: jest.fn(),
  verifyRefreshToken: jest.fn(),
}));

const mockUser = {
  id: 'user-1',
  email: 'farmer@example.com',
  name: 'Jane Farmer',
  role: 'farmer',
  passwordHash: 'hashed-password',
};

describe('authService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('register', () => {
    it('creates a new user when email is not taken', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
      (prisma.user.create as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.register({
        name: 'Jane Farmer',
        email: 'farmer@example.com',
        password: 'password123',
      });

      expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'farmer@example.com' } });
      expect(bcrypt.hash).toHaveBeenCalledWith('password123', 10);
      expect(prisma.user.create).toHaveBeenCalledWith({
        data: {
          email: 'farmer@example.com',
          name: 'Jane Farmer',
          phone: null,
          whatsappPref: false,
          role: 'farmer',
          passwordHash: 'hashed-password',
        },
        select: { id: true, email: true, name: true, role: true },
      });
      expect(result).toEqual(mockUser);
    });

    it('throws VALIDATION_ERROR when email already registered', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      await expect(
        authService.register({ name: 'Jane', email: 'farmer@example.com', password: 'password123' }),
      ).rejects.toMatchObject({ code: 'VALIDATION_ERROR', statusCode: 400 });
    });
  });

  describe('login', () => {
    it('returns user when credentials are valid', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);

      const result = await authService.login('farmer@example.com', 'password123');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: 'farmer@example.com' } });
      expect(bcrypt.compare).toHaveBeenCalledWith('password123', 'hashed-password');
      expect(result).toEqual({
        id: 'user-1',
        email: 'farmer@example.com',
        name: 'Jane Farmer',
        role: 'farmer',
      });
    });

    it('throws UNAUTHORIZED when user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(authService.login('unknown@example.com', 'password123')).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        statusCode: 401,
      });
    });

    it('throws UNAUTHORIZED when password is wrong', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);

      await expect(authService.login('farmer@example.com', 'wrongpassword')).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        statusCode: 401,
      });
    });
  });

  describe('refresh', () => {
    it('throws UNAUTHORIZED when no refresh token provided', async () => {
      await expect(authService.refresh(undefined, {} as any)).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        statusCode: 401,
      });
    });

    it('throws UNAUTHORIZED when refresh token is invalid', async () => {
      (verifyRefreshToken as jest.Mock).mockReturnValue(null);

      await expect(authService.refresh('invalid-token', {} as any)).rejects.toMatchObject({
        code: 'UNAUTHORIZED',
        statusCode: 401,
      });
    });
  });

  describe('getMe', () => {
    it('returns user profile when found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(mockUser);

      const result = await authService.getMe('user-1');

      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { id: 'user-1' },
        select: { id: true, email: true, name: true, phone: true, whatsappPref: true, role: true },
      });
      expect(result).toEqual(mockUser);
    });

    it('throws NOT_FOUND when user not found', async () => {
      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(authService.getMe('nonexistent')).rejects.toMatchObject({
        code: 'NOT_FOUND',
        statusCode: 404,
      });
    });
  });
});

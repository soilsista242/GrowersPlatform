// packages/backend/jest.config.js
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/src'],
  testMatch: ['**/__tests__/**/*.test.ts', '**/*.test.ts'],
  moduleNameMapper: {
    '^@soilsista/shared$': '<rootDir>/../shared/src/index.ts',
  },
  setupFilesAfterEnv: [],
  testTimeout: 10000,
};

const nextJest = require('next/jest');

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files in your test environment
  dir: './',
});

// Add any custom config to be passed to Jest
const customJestConfig = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  testEnvironment: 'jest-environment-jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  modulePathIgnorePatterns: ['<rootDir>/.claude/'],
  testPathIgnorePatterns: ['/node_modules/', '/.next/', '<rootDir>/.claude/'],
};

module.exports = async () => {
  const config = await createJestConfig(customJestConfig)();
  // With next/jest's default patterns, next/image cannot find its custom loader in tests.
  config.transformIgnorePatterns = ['/node_modules/', '^.+\\.module\\.(css|sass|scss)$'];
  return config;
};

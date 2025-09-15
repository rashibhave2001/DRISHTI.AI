// Jest setup file for DRISHTI Backend tests

// Set test environment
process.env.NODE_ENV = 'test';

// Global test timeout
jest.setTimeout(30000);

// Global test cleanup
afterAll(async () => {
  // Clean up any test resources
  jest.clearAllMocks();
});
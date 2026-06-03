// Jest setup file for additional configuration if needed
jest.mock('expo-router', () => ({
  router: {
    push: jest.fn(),
  },
}));

jest.mock('@tanstack/react-query', () => ({
  useMutation: jest.fn(() => ({
    mutateAsync: jest.fn(),
  })),
  useQueryClient: jest.fn(),
}));

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_32_characters_minimum';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/banking_account_test';
process.env.KAFKA_BROKERS = 'localhost:9092';

jest.mock('../src/config/database.js', () => {
  const mockTx = {
    $queryRaw: jest.fn(),
    bankAccount: {
      create: jest.fn(),
      update: jest.fn(),
      findUnique: jest.fn(),
    },
    accountHold: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    balanceHistory: {
      create: jest.fn(),
      findFirst: jest.fn(),
    },
  };

  return {
    prisma: {
      ...mockTx,
      $transaction: jest.fn(async (fn: (tx: typeof mockTx) => Promise<unknown>) => fn(mockTx)),
    },
  };
});

jest.mock('../src/config/kafka.js', () => ({
  getKafkaProducer: jest.fn().mockResolvedValue(null),
}));

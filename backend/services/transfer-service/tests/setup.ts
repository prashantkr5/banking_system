process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test_jwt_secret_key_32_characters_minimum';
process.env.DATABASE_URL = 'postgresql://test:test@localhost:5432/banking_transfer_test';
process.env.KAFKA_BROKERS = 'localhost:9092';
process.env.ACCOUNT_SERVICE_URL = 'http://localhost:3003';
process.env.LEDGER_SERVICE_URL = 'http://localhost:3005';
process.env.RISK_SERVICE_URL = 'http://localhost:3006';

jest.mock('../src/config/database.js', () => ({
  prisma: {
    $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
    idempotencyRecord: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    transfer: {
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
  },
}));

jest.mock('../src/config/redis.js', () => ({
  redis: {
    get: jest.fn().mockResolvedValue(null),
    set: jest.fn().mockResolvedValue('OK'),
    del: jest.fn().mockResolvedValue(1),
  },
}));

jest.mock('../src/config/kafka.js', () => ({
  getKafkaProducer: jest.fn().mockResolvedValue(null),
}));

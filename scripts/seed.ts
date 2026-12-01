/**
 * Seed script for local/demo environments via Kong API Gateway (:8000).
 * Usage: npx tsx scripts/seed.ts
 */

const GATEWAY_URL = process.env.GATEWAY_URL || 'http://localhost:8000';

interface ApiJson<T = Record<string, unknown>> {
  success: boolean;
  message?: string;
  data?: T;
}

async function apiRequest<T>(
  path: string,
  method: 'GET' | 'POST',
  body?: unknown,
  token?: string
): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${GATEWAY_URL}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = (await res.json()) as ApiJson<T>;
  if (!res.ok || !json.success) {
    throw new Error(`Request ${method} ${path} failed (${res.status}): ${JSON.stringify(json)}`);
  }
  return json.data as T;
}

async function registerOrLogin(email: string, password: string, role: 'ADMIN' | 'CUSTOMER') {
  try {
    return await apiRequest<{ user: { id: string; email: string }; tokens: { accessToken: string } }>(
      '/v1/auth/register',
      'POST',
      { email, password, role }
    );
  } catch {
    return apiRequest<{ user: { id: string; email: string }; tokens: { accessToken: string } }>(
      '/v1/auth/login',
      'POST',
      { email, password }
    );
  }
}

async function main() {
  console.log(`Seeding AegisBank via ${GATEWAY_URL}...`);

  // 1. Seed Admin & Customer Auth Users
  const admin = await registerOrLogin('admin@bank.com', 'AdminPass@2026', 'ADMIN');
  console.log(`Admin ready: ${admin.user.email} (${admin.user.id})`);

  const john = await registerOrLogin('john@example.com', 'CustomerPass@2026', 'CUSTOMER');
  const johnToken = john.tokens.accessToken;
  console.log(`Customer user ready: ${john.user.email} (${john.user.id})`);

  // 2. Create or fetch John's Customer Profile
  let customerId: string;
  try {
    const created = await apiRequest<{ customer: { id: string } }>(
      '/v1/customers',
      'POST',
      {
        firstName: 'John',
        lastName: 'Doe',
        dateOfBirth: '1992-05-14',
        phoneNumber: '+15550192834',
        street: '100 Wall Street',
        city: 'New York',
        state: 'NY',
        postalCode: '10005',
        country: 'US',
      },
      johnToken
    );
    customerId = created.customer.id;
    console.log(`Created customer profile: ${customerId}`);
  } catch {
    const existing = await apiRequest<{ customer: { id: string } }>('/v1/customers/me', 'GET', undefined, johnToken);
    customerId = existing.customer.id;
    console.log(`Using existing customer profile: ${customerId}`);
  }

  // 3. Create Checking and Savings Accounts
  const checking = await apiRequest<{ account: { id: string; accountNumber: string; balanceFormatted: string } }>(
    '/v1/accounts',
    'POST',
    {
      customerId,
      accountType: 'CHECKING',
      currency: 'USD',
      initialDeposit: 5000,
    },
    johnToken
  );
  console.log(`Created CHECKING account: ${checking.account.accountNumber} (${checking.account.id}) — ${checking.account.balanceFormatted}`);

  const savings = await apiRequest<{ account: { id: string; accountNumber: string; balanceFormatted: string } }>(
    '/v1/accounts',
    'POST',
    {
      customerId,
      accountType: 'SAVINGS',
      currency: 'USD',
      initialDeposit: 12000,
    },
    johnToken
  );
  console.log(`Created SAVINGS account: ${savings.account.accountNumber} (${savings.account.id}) — ${savings.account.balanceFormatted}`);

  console.log('Seed completed successfully.');
}

main().catch((err) => {
  console.error('Seed script failed:', err);
  process.exit(1);
});

const request = require('supertest');
const app = require('../server');

describe('API Endpoints', () => {
  describe('Protected Routes', () => {
    const protectedRoutes = [
      { method: 'get', path: '/api/clients' },
      { method: 'get', path: '/api/bookings' },
      { method: 'get', path: '/api/expenses' },
      { method: 'get', path: '/api/commissions' },
      { method: 'get', path: '/api/invoices' },
      { method: 'get', path: '/api/reports/dashboard' },
      { method: 'get', path: '/api/dashboard' },
      { method: 'get', path: '/api/upload/history' },
    ];

    protectedRoutes.forEach(({ method, path }) => {
      it(`should return 401 for ${method.toUpperCase()} ${path} without auth`, async () => {
        const res = await request(app)[method](path);
        expect(res.status).toBe(401);
      });
    });
  });

  describe('Public Routes', () => {
    it('GET /api/currency/supported should return currencies', async () => {
      const res = await request(app).get('/api/currency/supported');
      expect(res.status).toBe(200);
      expect(res.body.currencies).toBeDefined();
      expect(res.body.currencies.length).toBe(4);
    });

    it('GET /api/currency/rates should return rates', async () => {
      const res = await request(app).get('/api/currency/rates?base=USD');
      expect(res.status).toBe(200);
      expect(res.body.base).toBe('USD');
    });

    it('GET /api/currency/convert should convert amounts', async () => {
      const res = await request(app).get('/api/currency/convert?amount=100&from=USD&to=GBP');
      expect(res.status).toBe(200);
      expect(res.body.convertedAmount).toBeDefined();
    });

    it('GET /api/currency/convert should reject missing params', async () => {
      const res = await request(app).get('/api/currency/convert');
      expect(res.status).toBe(400);
    });
  });

  describe('Validation', () => {
    it('POST /api/auth/register should validate email', async () => {
      const res = await request(app).post('/api/auth/register').send({
        email: 'invalid',
        password: 'Test1234',
        firstName: 'Test',
        lastName: 'User',
      });
      expect(res.status).toBe(400);
      expect(res.body.details).toBeDefined();
    });

    it('POST /api/auth/login should validate fields', async () => {
      const res = await request(app).post('/api/auth/login').send({});
      expect(res.status).toBe(400);
    });
  });

  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/nonexistent');
      expect(res.status).toBe(404);
      expect(res.body.error).toBe('Route not found');
    });
  });
});

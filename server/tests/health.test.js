const request = require('supertest');
const { app } = require('../server');

describe('Health endpoint', () => {
    test('GET /api/health returns status ok', async () => {
        const response = await request(app).get('/api/health');

        expect(response.statusCode).toBe(200);
        expect(response.body).toEqual({
            status: 'ok'
        });
    });
});

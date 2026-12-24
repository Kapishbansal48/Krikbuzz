jest.mock('../models/User', () => ({
    findOne: jest.fn(),
    create: jest.fn()
}));

const request = require('supertest');
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const { app } = require('../server');

describe('Authentication API', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // 1. Signup rejects missing fields
    test('Signup rejects missing fields', async () => {
        const response = await request(app)
            .post('/api/auth/signup')
            .send({});

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            'Name, email and password are required'
        );
        expect(User.findOne).not.toHaveBeenCalled();
    });

    // 2. Signup rejects invalid input types
    test('Signup rejects invalid input types', async () => {
        const response = await request(app)
            .post('/api/auth/signup')
            .send({
                name: 123,
                email: 'test@example.com',
                password: 'Password123!'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe('Invalid input types');
        expect(User.findOne).not.toHaveBeenCalled();
    });

    // 3. Signup rejects short passwords
    test('Signup rejects passwords shorter than 8 characters', async () => {
        const response = await request(app)
            .post('/api/auth/signup')
            .send({
                name: 'Test User',
                email: 'test@example.com',
                password: '123'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            'Password must contain at least 8 characters'
        );
        expect(User.findOne).not.toHaveBeenCalled();
    });

    // 4. Signup rejects duplicate emails
    test('Signup rejects an already registered email', async () => {
        User.findOne.mockResolvedValue({
            _id: 'existing-user',
            email: 'test@example.com'
        });

        const response = await request(app)
            .post('/api/auth/signup')
            .send({
                name: 'Test User',
                email: 'TEST@example.com',
                password: 'Password123!'
            });

        expect(response.statusCode).toBe(409);
        expect(response.body.message).toBe(
            'Email already registered'
        );

        expect(User.findOne).toHaveBeenCalledWith({
            email: 'test@example.com'
        });

        expect(User.create).not.toHaveBeenCalled();
    });

    // 5. Signup succeeds
    test('Signup creates a user and returns a JWT', async () => {
        const mockUser = {
            _id: 'user123',
            name: 'Test User',
            email: 'test@example.com',
            role: 'fan',
            points: 0
        };

        User.findOne.mockResolvedValue(null);

        jest.spyOn(bcrypt, 'hash')
            .mockResolvedValue('hashedPassword');

        User.create.mockResolvedValue(mockUser);

        const response = await request(app)
            .post('/api/auth/signup')
            .send({
                name: ' Test User ',
                email: ' TEST@EXAMPLE.COM ',
                password: 'Password123!'
            });

        expect(response.statusCode).toBe(201);
        expect(response.body.token).toBeDefined();

        expect(response.body.user).toEqual({
            id: 'user123',
            name: 'Test User',
            email: 'test@example.com',
            role: 'fan',
            points: 0
        });

        expect(bcrypt.hash).toHaveBeenCalledWith(
            'Password123!',
            12
        );

        expect(User.create).toHaveBeenCalledWith({
            name: 'Test User',
            email: 'test@example.com',
            password: 'hashedPassword',
            role: 'fan'
        });
    });

    // 6. Signup handles duplicate-key database error
    test('Signup returns 409 when database reports duplicate email', async () => {
        const errorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        User.findOne.mockResolvedValue(null);

        jest.spyOn(bcrypt, 'hash')
            .mockResolvedValue('hashedPassword');

        User.create.mockRejectedValue({
            code: 11000,
            message: 'Duplicate key'
        });

        const response = await request(app)
            .post('/api/auth/signup')
            .send({
                name: 'Test User',
                email: 'test@example.com',
                password: 'Password123!'
            });

        expect(response.statusCode).toBe(409);
        expect(response.body.message).toBe(
            'Email already registered'
        );

        errorSpy.mockRestore();
    });

    // 7. Signup handles unexpected errors
    test('Signup returns 500 when database lookup fails', async () => {
        const errorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        User.findOne.mockRejectedValue(
            new Error('Database unavailable')
        );

        const response = await request(app)
            .post('/api/auth/signup')
            .send({
                name: 'Test User',
                email: 'test@example.com',
                password: 'Password123!'
            });

        expect(response.statusCode).toBe(500);
        expect(response.body.message).toBe('Signup failed');

        errorSpy.mockRestore();
    });

    // 8. Login rejects missing fields
    test('Login rejects missing credentials', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({});

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            'Email and password are required'
        );
        expect(User.findOne).not.toHaveBeenCalled();
    });

    // 9. Login rejects invalid input types
    test('Login rejects invalid input types', async () => {
        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 123,
                password: 'Password123!'
            });

        expect(response.statusCode).toBe(400);
        expect(response.body.message).toBe(
            'Email and password are required'
        );
        expect(User.findOne).not.toHaveBeenCalled();
    });

    // 10. Login rejects unknown users
    test('Login rejects invalid credentials', async () => {
        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue(null)
        });

        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'invalid-user@example.com',
                password: 'WrongPassword123!'
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe(
            'Invalid email or password'
        );

        expect(User.findOne).toHaveBeenCalledWith({
            email: 'invalid-user@example.com'
        });
    });

    // 11. Login rejects incorrect passwords
    test('Login rejects an incorrect password', async () => {
        const mockUser = {
            _id: 'user123',
            name: 'Test User',
            email: 'test@example.com',
            password: 'hashedPassword',
            role: 'fan',
            points: 50
        };

        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue(mockUser)
        });

        jest.spyOn(bcrypt, 'compare').mockResolvedValue(false);

        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'test@example.com',
                password: 'WrongPassword123!'
            });

        expect(response.statusCode).toBe(401);
        expect(response.body.message).toBe(
            'Invalid email or password'
        );
    });

    // 12. Login succeeds
    test('Login succeeds with valid credentials', async () => {
        const mockUser = {
            _id: 'user123',
            name: 'Test User',
            email: 'test@example.com',
            password: 'hashedPassword',
            role: 'fan',
            points: 50
        };

        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue(mockUser)
        });

        jest.spyOn(bcrypt, 'compare').mockResolvedValue(true);

        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: ' TEST@EXAMPLE.COM ',
                password: 'Password123!'
            });

        expect(response.statusCode).toBe(200);
        expect(response.body.token).toBeDefined();

        expect(response.body.user).toEqual({
            id: 'user123',
            name: 'Test User',
            email: 'test@example.com',
            role: 'fan',
            points: 50
        });

        expect(User.findOne).toHaveBeenCalledWith({
            email: 'test@example.com'
        });
    });

    // 13. Login handles database errors
    test('Login returns 500 when database lookup fails', async () => {
        const errorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        User.findOne.mockReturnValue({
            select: jest.fn().mockRejectedValue(
                new Error('Database unavailable')
            )
        });

        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'test@example.com',
                password: 'Password123!'
            });

        expect(response.statusCode).toBe(500);
        expect(response.body.message).toBe('Login failed');

        errorSpy.mockRestore();
    });

    // 14. Login handles password comparison errors
    test('Login returns 500 when password comparison fails', async () => {
        const errorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        const mockUser = {
            _id: 'user123',
            password: 'hashedPassword'
        };

        User.findOne.mockReturnValue({
            select: jest.fn().mockResolvedValue(mockUser)
        });

        jest.spyOn(bcrypt, 'compare').mockRejectedValue(
            new Error('Password comparison failed')
        );

        const response = await request(app)
            .post('/api/auth/login')
            .send({
                email: 'test@example.com',
                password: 'Password123!'
            });

        expect(response.statusCode).toBe(500);
        expect(response.body.message).toBe('Login failed');

        errorSpy.mockRestore();
    });
});

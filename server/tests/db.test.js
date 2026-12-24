jest.mock('mongoose', () => ({
    connect: jest.fn()
}));

const mongoose = require('mongoose');
const connectDB = require('../config/db');

describe('Database Configuration', () => {
    let consoleLogSpy;
    let consoleErrorSpy;
    let processExitSpy;

    beforeEach(() => {
        jest.clearAllMocks();

        consoleLogSpy = jest
            .spyOn(console, 'log')
            .mockImplementation(() => {});

        consoleErrorSpy = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        processExitSpy = jest
            .spyOn(process, 'exit')
            .mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test('connects successfully to MongoDB', async () => {
        process.env.MONGO_URI = 'mongodb://localhost:27017/krikbuzz';

        mongoose.connect.mockResolvedValue({
            connection: {
                host: 'localhost'
            }
        });

        await connectDB();

        expect(mongoose.connect).toHaveBeenCalledWith(
            process.env.MONGO_URI
        );

        expect(consoleLogSpy).toHaveBeenCalledWith(
            'MongoDB Connected: localhost'
        );

        expect(processExitSpy).not.toHaveBeenCalled();
    });

    test('handles MongoDB connection failure', async () => {
        const error = new Error('Database unavailable');

        mongoose.connect.mockRejectedValue(error);

        await connectDB();

        expect(consoleErrorSpy).toHaveBeenCalledWith(
            'MongoDB Connection Failed:',
            'Database unavailable'
        );

        expect(processExitSpy).toHaveBeenCalledWith(1);
    });
});
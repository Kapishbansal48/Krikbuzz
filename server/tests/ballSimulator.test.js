jest.mock('../services/ballService', () => ({
    saveBall: jest.fn()
}));

const { saveBall } = require('../services/ballService');
const { startSimulator } = require('../simulator/ballSimulator');

const stopError = new Error('Stop simulator test');

const outcomes = [
    { runs: 0, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
    { runs: 1, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
    { runs: 2, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
    { runs: 3, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
    { runs: 4, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
    { runs: 6, extras: 0, extraType: 'none', isLegal: true, isWicket: false },
    { runs: 0, extras: 1, extraType: 'wide', isLegal: false, isWicket: false },
    { runs: 0, extras: 1, extraType: 'no-ball', isLegal: false, isWicket: false },
    { runs: 0, extras: 0, extraType: 'none', isLegal: true, isWicket: true }
];

describe('Ball Simulator', () => {
    let logSpy;
    let errorSpy;
    let timeoutSpy;
    let randomSpy;

    beforeEach(() => {
        jest.clearAllMocks();

        logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
        errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

        // Stop the infinite loop after one delivery.
        timeoutSpy = jest.spyOn(global, 'setTimeout').mockImplementation(() => {
            throw stopError;
        });
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    test.each(outcomes.map((outcome, index) => [index, outcome]))(
        'generates the correct delivery for outcome index %i',
        async (index, expectedOutcome) => {
            randomSpy = jest.spyOn(Math, 'random')
                .mockReturnValueOnce((index + 0.1) / outcomes.length)
                .mockReturnValueOnce(0.25)
                .mockReturnValueOnce(0.5);

            saveBall.mockResolvedValue({
                seq: 1,
                runs: expectedOutcome.runs,
                extras: expectedOutcome.extras
            });

            await expect(
                startSimulator('match-123')
            ).rejects.toBe(stopError);

            expect(saveBall).toHaveBeenCalledTimes(1);

            const [matchId, delivery] = saveBall.mock.calls[0];

            expect(matchId).toBe('match-123');

            expect(delivery).toEqual({
                ...expectedOutcome,
                batter: 'Virat Kohli',
                bowler: 'Mitchell Starc',
                wicketType: expectedOutcome.isWicket ? 'bowled' : null,
                commentary: 'A new delivery in the demo match!'
            });

            expect(randomSpy).toHaveBeenCalledTimes(3);
        }
    );

    test('logs simulator startup message', async () => {
        saveBall.mockResolvedValue({
            seq: 1,
            runs: 4,
            extras: 0
        });

        await expect(
            startSimulator('match-456')
        ).rejects.toBe(stopError);

        expect(logSpy).toHaveBeenCalledWith(
            'Simulator started for match: match-456'
        );
    });

    test('logs successfully saved ball details', async () => {
        saveBall.mockResolvedValue({
            seq: 12,
            runs: 4,
            extras: 0
        });

        await expect(
            startSimulator('match-123')
        ).rejects.toBe(stopError);

        expect(logSpy).toHaveBeenCalledWith(
            'Ball #12: 4 runs'
        );
    });

    test('logs simulator error when saveBall fails', async () => {
        const error = new Error('Database unavailable');

        saveBall.mockRejectedValue(error);

        await expect(
            startSimulator('match-123')
        ).rejects.toBe(stopError);

        expect(errorSpy).toHaveBeenCalledWith(
            'Simulator error:',
            'Database unavailable'
        );
    });

    test('waits 2500 milliseconds between deliveries', async () => {
        saveBall.mockResolvedValue({
            seq: 1,
            runs: 1,
            extras: 0
        });

        await expect(
            startSimulator('match-123')
        ).rejects.toBe(stopError);

        expect(timeoutSpy).toHaveBeenCalledTimes(1);
        expect(timeoutSpy).toHaveBeenCalledWith(
            expect.any(Function),
            2500
        );
    });
});

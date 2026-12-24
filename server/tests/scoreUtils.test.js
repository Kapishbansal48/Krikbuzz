const { calculateScore } = require('../utils/scoreUtils');

describe('calculateScore', () => {

    test('should calculate score with completed overs', () => {
        const match = {
            runs: 120,
            wickets: 3,
            legalBalls: 60
        };

        expect(calculateScore(match)).toEqual({
            runs: 120,
            wickets: 3,
            overs: '10.0',
            legalBalls: 60,
            runRate: 12
        });
    });

    test('should calculate score with remaining balls', () => {
        const match = {
            runs: 45,
            wickets: 2,
            legalBalls: 29
        };

        expect(calculateScore(match)).toEqual({
            runs: 45,
            wickets: 2,
            overs: '4.5',
            legalBalls: 29,
            runRate: 9.31
        });
    });

    test('should return zero run rate when no legal balls are bowled', () => {
        const match = {
            runs: 0,
            wickets: 0,
            legalBalls: 0
        };

        expect(calculateScore(match)).toEqual({
            runs: 0,
            wickets: 0,
            overs: '0.0',
            legalBalls: 0,
            runRate: 0
        });
    });

    test('should handle missing match values using defaults', () => {
        expect(calculateScore({})).toEqual({
            runs: 0,
            wickets: 0,
            overs: '0.0',
            legalBalls: 0,
            runRate: 0
        });
    });

    test('should round run rate to two decimal places', () => {
        const match = {
            runs: 50,
            wickets: 1,
            legalBalls: 27
        };

        expect(calculateScore(match).runRate).toBe(11.11);
    });

    test('should handle a score with zero runs', () => {
        const match = {
            runs: 0,
            wickets: 5,
            legalBalls: 36
        };

        expect(calculateScore(match)).toEqual({
            runs: 0,
            wickets: 5,
            overs: '6.0',
            legalBalls: 36,
            runRate: 0
        });
    });
});

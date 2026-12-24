const mockGenerateText = jest.fn();
const mockFindOneAndUpdate = jest.fn();

jest.mock('../services/aiProvider', () => ({
    generateText: (...args) => mockGenerateText(...args)
}));

jest.mock('../models/Commentary', () => ({
    findOneAndUpdate: (...args) => mockFindOneAndUpdate(...args)
}));

describe('AI Service', () => {
    let aiService;

    const sampleBall = {
        matchId: 'match-123',
        innings: 1,
        seq: 10,
        batter: 'Virat Kohli',
        bowler: 'Jasprit Bumrah',
        runs: 4,
        extras: 0,
        extraType: null,
        isWicket: false,
        wicketType: null
    };

    beforeEach(() => {
        jest.resetModules();

        jest.doMock('../services/aiProvider', () => ({
            generateText: (...args) => mockGenerateText(...args)
        }));

        jest.doMock('../models/Commentary', () => ({
            findOneAndUpdate: (...args) =>
                mockFindOneAndUpdate(...args)
        }));

        mockGenerateText.mockReset();
        mockFindOneAndUpdate.mockReset();

        mockFindOneAndUpdate.mockResolvedValue({});

        jest.spyOn(Date, 'now').mockReturnValue(100000);

        aiService = require('../services/aiService');
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    // describe('generateFallbackCommentary', () => {
    //     test('generates wicket commentary', () => {
    //         const result = aiService.generateFallbackCommentary({
    //             ...sampleBall,
    //             isWicket: true
    //         });

    //         expect(result).toBe(
    //             'WICKET! Virat Kohli is dismissed by Jasprit Bumrah!'
    //         );
    //     });

    //     test('generates dot-ball commentary', () => {
    //         const result = aiService.generateFallbackCommentary({
    //             ...sampleBall,
    //             runs: 0,
    //             extras: 0
    //         });

    //         expect(result).toBe(
    //             'Jasprit Bumrah keeps things tight. No runs scored.'
    //         );
    //     });

    //     test('generates boundary commentary', () => {
    //         const result = aiService.generateFallbackCommentary({
    //             ...sampleBall,
    //             runs: 4
    //         });

    //         expect(result).toBe(
    //             'Virat Kohli scores 4 runs off Jasprit Bumrah!'
    //         );
    //     });

    //     test('includes extras when calculating total runs', () => {
    //         const result = aiService.generateFallbackCommentary({
    //             ...sampleBall,
    //             runs: 1,
    //             extras: 3
    //         });

    //         expect(result).toBe(
    //             'Virat Kohli scores 4 runs off Jasprit Bumrah!'
    //         );
    //     });

    //     test('generates normal running commentary', () => {
    //         const result = aiService.generateFallbackCommentary({
    //             ...sampleBall,
    //             runs: 2
    //         });

    //         expect(result).toBe(
    //             'Virat Kohli takes 2 run(s) against Jasprit Bumrah.'
    //         );
    //     });
    // });

    describe('generateCommentary', () => {
        test('returns AI-generated commentary', async () => {
            mockGenerateText.mockResolvedValue(
                'What a brilliant boundary!'
            );

            const result = await aiService.generateCommentary(
                sampleBall
            );

            expect(result).toBe('What a brilliant boundary!');
            expect(mockGenerateText).toHaveBeenCalledTimes(1);
        });

        test('passes delivery information to the AI provider', async () => {
            mockGenerateText.mockResolvedValue('Great shot!');

            await aiService.generateCommentary(sampleBall);

            const [messages, options] =
                mockGenerateText.mock.calls[0];

            expect(messages).toHaveLength(2);
            expect(messages[0].role).toBe('system');
            expect(messages[0].content).toContain(
                'Do not invent match events'
            );

            expect(messages[1].role).toBe('user');

            const delivery = JSON.parse(messages[1].content);

            expect(delivery).toEqual({
                batter: 'Virat Kohli',
                bowler: 'Jasprit Bumrah',
                runs: 4,
                extras: 0,
                extraType: null,
                isWicket: false,
                wicketType: null
            });

            expect(options).toEqual({
                temperature: 0.6,
                maxTokens: 1024
            });
        });

        test('uses fallback when AI returns empty text', async () => {
            mockGenerateText.mockResolvedValue('');

            const result = await aiService.generateCommentary(
                sampleBall
            );

            expect(result).toBe(
                'Virat Kohli scores 4 runs off Jasprit Bumrah!'
            );
        });

        test('uses fallback when AI returns null', async () => {
            mockGenerateText.mockResolvedValue(null);

            const result = await aiService.generateCommentary({
                ...sampleBall,
                runs: 0
            });

            expect(result).toBe(
                'Jasprit Bumrah keeps things tight. No runs scored.'
            );
        });

        test('uses fallback when AI provider throws an error', async () => {
            mockGenerateText.mockRejectedValue(
                new Error('AI unavailable')
            );

            const result = await aiService.generateCommentary({
                ...sampleBall,
                runs: 1
            });

            expect(result).toBe(
                'Virat Kohli takes 1 run(s) against Jasprit Bumrah.'
            );
        });
    });

    describe('generateAndSaveCommentary', () => {
        test('generates AI commentary for an important event', async () => {
            mockGenerateText.mockResolvedValue('Massive six!');

            await aiService.generateAndSaveCommentary({
                ...sampleBall,
                runs: 6
            });

            expect(mockGenerateText).toHaveBeenCalledTimes(1);

            expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
                {
                    matchId: 'match-123',
                    seq: 10
                },
                expect.objectContaining({
                    matchId: 'match-123',
                    innings: 1,
                    seq: 10,
                    text: 'Massive six!',
                    status: 'completed'
                }),
                {
                    upsert: true,
                    returnDocument: 'after',
                    setDefaultsOnInsert: true
                }
            );
        });

        test('uses fallback for a normal delivery', async () => {
            await aiService.generateAndSaveCommentary({
                ...sampleBall,
                runs: 1
            });

            expect(mockGenerateText).not.toHaveBeenCalled();

            expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
                expect.any(Object),
                expect.objectContaining({
                    text: 'Virat Kohli takes 1 run(s) against Jasprit Bumrah.',
                    status: 'completed'
                }),
                expect.any(Object)
            );
        });

        test('uses fallback for a dot ball', async () => {
            await aiService.generateAndSaveCommentary({
                ...sampleBall,
                runs: 0
            });

            expect(mockGenerateText).not.toHaveBeenCalled();

            expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
                expect.any(Object),
                expect.objectContaining({
                    text: 'Jasprit Bumrah keeps things tight. No runs scored.'
                }),
                expect.any(Object)
            );
        });

        test('uses fallback when an important event occurs within the rate limit', async () => {
            mockGenerateText.mockResolvedValue('First boundary!');

            await aiService.generateAndSaveCommentary({
                ...sampleBall,
                runs: 4
            });

            await aiService.generateAndSaveCommentary({
                ...sampleBall,
                seq: 11,
                runs: 6
            });

            expect(mockGenerateText).toHaveBeenCalledTimes(1);

            expect(mockFindOneAndUpdate).toHaveBeenCalledTimes(2);

            expect(mockFindOneAndUpdate.mock.calls[1][1].text).toBe(
                'Virat Kohli scores 6 runs off Jasprit Bumrah!'
            );
        });

        test('uses fallback when AI commentary generation fails', async () => {
            mockGenerateText.mockRejectedValue(
                new Error('AI unavailable')
            );

            await aiService.generateAndSaveCommentary({
                ...sampleBall,
                runs: 4
            });

            expect(mockFindOneAndUpdate).toHaveBeenCalledWith(
                expect.any(Object),
                expect.objectContaining({
                    text: 'Virat Kohli scores 4 runs off Jasprit Bumrah!',
                    status: 'completed'
                }),
                expect.any(Object)
            );
        });

        test('does not throw when saving commentary fails', async () => {
            mockFindOneAndUpdate.mockRejectedValue(
                new Error('Database unavailable')
            );

            await expect(
                aiService.generateAndSaveCommentary({
                    ...sampleBall,
                    runs: 1
                })
            ).resolves.toBeUndefined();
        });
    });

    describe('answerMatchQuestion', () => {
        const matchContext = {
            matchId: 'match-123',
            team1: 'India',
            team2: 'Australia',
            score: {
                runs: 120,
                wickets: 3,
                overs: '15.2'
            }
        };

        test('returns the AI-generated answer', async () => {
            mockGenerateText.mockResolvedValue(
                'India has scored 120 runs.'
            );

            const result = await aiService.answerMatchQuestion(
                'What is the current score?',
                matchContext
            );

            expect(result).toBe('India has scored 120 runs.');
        });

        test('passes the question and match context to the AI provider', async () => {
            mockGenerateText.mockResolvedValue('India: 120/3');

            await aiService.answerMatchQuestion(
                'Current score?',
                matchContext
            );

            const [messages, options] =
                mockGenerateText.mock.calls[0];

            expect(messages).toHaveLength(2);
            expect(messages[0].content).toContain(
                'Answer using ONLY the match data supplied'
            );

            expect(JSON.parse(messages[1].content)).toEqual({
                question: 'Current score?',
                matchContext
            });

            expect(options).toEqual({
                temperature: 0.2,
                maxTokens: 1024
            });
        });

        test('returns a default response when AI returns empty text', async () => {
            mockGenerateText.mockResolvedValue('');

            const result = await aiService.answerMatchQuestion(
                'Current score?',
                matchContext
            );

            expect(result).toBe(
                'I could not generate an answer. Please try again.'
            );
        });

        test('throws a safe error when AI provider fails', async () => {
            mockGenerateText.mockRejectedValue(
                new Error('Provider unavailable')
            );

            await expect(
                aiService.answerMatchQuestion(
                    'Current score?',
                    matchContext
                )
            ).rejects.toThrow(
                'AI service is temporarily unavailable.'
            );
        });
    });
});

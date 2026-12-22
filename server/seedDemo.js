require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Match = require('./models/Match');

const seedDemoMatch = async () => {
    try {
        await connectDB();

        const demoMatch = {
            matchId: 'demo',

            team1: {
                name: 'India',
                shortName: 'IND'
            },

            team2: {
                name: 'Australia',
                shortName: 'AUS'
            },

            status: 'live',

            currentInnings: 1,

            battingTeam: 'India',
            bowlingTeam: 'Australia',

            runs: 0,
            wickets: 0,
            legalBalls: 0,
            lastSeq: 0
        };

        await Match.findOneAndUpdate(
            { matchId: 'demo' },
            { $setOnInsert: demoMatch },
            {
                upsert: true,
                new: true,
                setDefaultsOnInsert: true
            }
        );

        console.log('Demo match created or already exists!');

    } catch (error) {
        console.error('Seeding failed:', error.message);
        process.exitCode = 1;

    } finally {
        await mongoose.disconnect();
    }
};

seedDemoMatch();

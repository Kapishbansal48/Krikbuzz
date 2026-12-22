require('dotenv').config();

const User = require('./models/User');
const Match = require('./models/Match');
const Ball = require('./models/Ball');
const Prediction = require('./models/Prediction');
const Chat = require('./models/Chat');
const Commentary = require('./models/Commentary');

console.log('All models loaded successfully!');

console.log({
    User: !!User,
    Match: !!Match,
    Ball: !!Ball,
    Prediction: !!Prediction,
    Chat: !!Chat,
    Commentary: !!Commentary
});
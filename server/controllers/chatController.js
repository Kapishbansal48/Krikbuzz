const Match = require('../models/Match');
const Chat = require('../models/Chat');
const { broadcastChat } = require('../websocket/socketServer');
const { moderateMessage } = require('../services/aiModerationService');

const sendMessage = async (req, res) => {
    try {
        const { id } = req.params;
        const { text } = req.body;

        if (!text || typeof text !== 'string' || !text.trim()) {
            return res.status(400).json({
                message: 'Message cannot be empty'
            });
        }

        if (text.length > 500) {
            return res.status(400).json({
                message: 'Message cannot exceed 500 characters'
            });
        }

        const match = await Match.findOne({ matchId: id });

        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        // Step 1: Check message using AI moderation
        let isAllowed;

        try {
            isAllowed = await moderateMessage(text.trim());
        } catch (error) {
            return res.status(503).json({
                message: 'Message moderation is temporarily unavailable'
            });
        }

        // Step 2: Reject abusive messages
        if (!isAllowed) {
            return res.status(422).json({
                message: 'Your message violates chat guidelines'
            });
        }

        // Step 3: Save approved message
        const message = await Chat.create({
            matchId: id,
            userId: req.user._id,
            name: req.user.name,
            text: text.trim(),
            moderated: true
        });

        // Step 4: Broadcast approved message
        broadcastChat(id, message);

        return res.status(201).json({
            message: 'Chat message sent successfully',
            chat: message
        });

    } catch (error) {
        console.error('Chat error:', error.message);

        return res.status(500).json({
            message: 'Failed to send chat message'
        });
    }
};

const getChatMessages = async (req, res) => {
    try {
        const { id } = req.params;

        const match = await Match.findOne({ matchId: id });

        if (!match) {
            return res.status(404).json({
                message: 'Match not found'
            });
        }

        const chats = await Chat.find({ matchId: id })
            .sort({ createdAt: -1 })
            .limit(50)
            .lean();

        return res.status(200).json({
            chats: chats.reverse()
        });

    } catch (error) {
        console.error('Chat history error:', error.message);

        return res.status(500).json({
            message: 'Failed to fetch chat history'
        });
    }
};

module.exports = {
    sendMessage,
    getChatMessages
};
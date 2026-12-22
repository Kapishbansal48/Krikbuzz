const express = require('express');
const { protect } = require('../middleware/authMiddleware');

const router = express.Router();

const {
    signup,
    login
} = require('../controllers/authController');

router.post('/signup', signup);

router.post('/login', login);

router.get('/me', protect, (req, res) => {
    res.json({
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
            points: req.user.points
        }
    });
});

module.exports = router;

const express = require('express');

const router = express.Router({ mergeParams: true });

const {
    getCommentaries
} = require('../controllers/commentaryController');

router.get('/', getCommentaries);

module.exports = router;
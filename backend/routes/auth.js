const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const bcrypt = require('bcrypt');
const User = require('../models/User');

// Login or Register via Phone (Simplified for WhatsApp clone)
router.post('/login', async (req, res) => {
    try {
        const { phone, name } = req.body;

        if (!phone) {
            return res.status(400).json({ message: 'Phone number is required' });
        }

        // Find user or create new one if it doesn't exist (like WhatsApp login flow)
        let user = await User.findOne({ phone });
        let isNewUser = false;

        if (!user) {
            if (!name) {
                // Require a name if registering for the first time
                return res.status(400).json({ message: 'Name is required for new registration' });
            }
            user = new User({ phone, name });
            await user.save();
            isNewUser = true;
        }

        // Create JWT Token
        const token = jwt.sign(
            { userId: user._id, phone: user.phone },
            process.env.JWT_SECRET || 'secret_chat_key',
            { expiresIn: '7d' }
        );

        res.status(200).json({
            message: 'Authentication successful',
            token,
            user: {
                _id: user._id,
                phone: user.phone,
                name: user.name,
                profilePic: user.profilePic
            },
            isNewUser
        });
    } catch (error) {
        console.error('Login Error:', error);
        res.status(500).json({ message: 'Server error during authentication' });
    }
});

// Get all users (to find people to chat with)
router.get('/users', async (req, res) => {
    try {
        // Excluding the current user (could be extracted from token in real implementation)
        const users = await User.find().select('-__v');
        res.status(200).json(users);
    } catch (error) {
        console.error('Fetch Users Error:', error);
        res.status(500).json({ message: 'Error fetching users' });
    }
});

module.exports = router;

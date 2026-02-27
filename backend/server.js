require('dotenv').config();
const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const mongoose = require('mongoose');
const Message = require('./models/Message'); // Import Message Model

const app = express();
app.use(cors());
app.use(express.json());

const server = http.createServer(app);

// Socket.io configuration
const io = new Server(server, {
    cors: {
        origin: '*', // Allow connections from the mobile app
        methods: ['GET', 'POST'],
    },
});

io.on('connection', (socket) => {
    console.log(`User connected: ${socket.id}`);

    // When a user logs in, they join their own "room" based on their User ID
    socket.on('join_own_room', (userId) => {
        socket.join(userId);
        console.log(`User ${userId} joined their own room`);
    });

    // Handle incoming messages
    socket.on('send_message', async (data) => {
        // data: { senderId, receiverId, content }
        console.log('Sending message:', data);
        try {
            // 1. Save to database
            const newMessage = new Message({
                senderId: data.senderId,
                receiverId: data.receiverId,
                content: data.content
            });
            await newMessage.save();

            // 2. Emit to the receiver's room (real-time delivery)
            io.to(data.receiverId).emit('receive_message', newMessage);

            // 3. Acknowledge back to sender
            socket.emit('message_sent_success', newMessage);

        } catch (error) {
            console.error('Error saving/sending message:', error);
            socket.emit('message_error', { error: 'Failed to send message' });
        }
    });

    socket.on('disconnect', () => {
        console.log(`User disconnected: ${socket.id}`);
    });
});

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/nhapp', {
    useNewUrlParser: true,
    useUnifiedTopology: true,
})
    .then(() => console.log('MongoDB Connected'))
    .catch(err => console.log('MongoDB Connection Error:', err));

// Routes
const authRoutes = require('./routes/auth');
app.use('/api/auth', authRoutes);

// Fetch message history between two users
app.get('/api/messages/:user1/:user2', async (req, res) => {
    try {
        const { user1, user2 } = req.params;
        const messages = await Message.find({
            $or: [
                { senderId: user1, receiverId: user2 },
                { senderId: user2, receiverId: user1 }
            ]
        }).sort({ createdAt: 1 }); // Oldest to newest
        res.json(messages);
    } catch (error) {
        res.status(500).json({ error: 'Failed to fetch messages' });
    }
});

app.get('/', (req, res) => {
    res.send('NHAPP Backend is running.');
});

if (process.env.NODE_ENV !== 'production') {
    const PORT = process.env.PORT || 5000;
    server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;

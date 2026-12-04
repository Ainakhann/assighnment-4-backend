const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const { appEvents } = require('../events/appEvents');

/**
 * Configures Socket.IO with JWT authentication and real-time room chat.
 */
function setupChatSocket(io) {
  // Socket.IO authentication middleware: verify JWT before allowing connection
  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers.authorization;
      const rawToken =
        socket.handshake.auth?.token ||
        (authHeader && authHeader.startsWith('Bearer ')
          ? authHeader.split(' ')[1]
          : null);

      if (!rawToken) {
        return next(new Error('Unauthorized: JWT token is required for chat.'));
      }

      const decoded = jwt.verify(rawToken, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select('-password');

      if (!user) {
        return next(new Error('Forbidden: User not found.'));
      }

      socket.user = user;
      next();
    } catch (error) {
      return next(new Error('Forbidden: Invalid or expired JWT token.'));
    }
  });

  io.on('connection', (socket) => {
    const defaultRoom = 'general';
    socket.currentRoom = defaultRoom;
    socket.join(defaultRoom);

    console.log(`Socket connected: ${socket.user.username} (${socket.id})`);

    // Notify users in the room that someone joined
    io.to(defaultRoom).emit('systemMessage', {
      room: defaultRoom,
      text: `${socket.user.username} joined #${defaultRoom}`,
      timestamp: new Date().toISOString(),
    });

    // Switch between chat rooms
    socket.on('joinRoom', (roomName) => {
      const targetRoom = (roomName || 'general').trim();
      if (!targetRoom || targetRoom === socket.currentRoom) return;

      const previousRoom = socket.currentRoom;
      socket.leave(previousRoom);
      socket.to(previousRoom).emit('systemMessage', {
        room: previousRoom,
        text: `${socket.user.username} left #${previousRoom}`,
        timestamp: new Date().toISOString(),
      });

      socket.join(targetRoom);
      socket.currentRoom = targetRoom;

      io.to(targetRoom).emit('systemMessage', {
        room: targetRoom,
        text: `${socket.user.username} joined #${targetRoom}`,
        timestamp: new Date().toISOString(),
      });
    });

    // Handle incoming chat messages
    socket.on('chatMessage', async (payload) => {
      try {
        const room = (payload?.room || socket.currentRoom || 'general').trim();
        const text = (payload?.text || '').trim();

        if (!text) return;

        // Save message in MongoDB
        const savedMessage = await Message.create({
          room,
          sender: socket.user._id,
          senderName: socket.user.username,
          senderRole: socket.user.role,
          text,
        });

        // Broadcast to all users in the room
        io.to(room).emit('chatMessage', {
          id: savedMessage._id,
          room: savedMessage.room,
          senderName: savedMessage.senderName,
          senderRole: savedMessage.senderRole,
          text: savedMessage.text,
          createdAt: savedMessage.createdAt,
        });

        // Emit EventEmitter event for activity logging
        appEvents.emit('chat:message', {
          room,
          senderName: socket.user.username,
          userId: socket.user._id.toString(),
        });
      } catch (error) {
        socket.emit('chatError', { message: 'Failed to send message.' });
      }
    });

    // Broadcast typing indicator to other users in the same room
    socket.on('typing', (payload) => {
      const room = (payload?.room || socket.currentRoom || 'general').trim();
      socket.to(room).emit('userTyping', {
        username: socket.user.username,
        room,
      });
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.user.username} (${socket.id})`);
      if (socket.currentRoom) {
        socket.to(socket.currentRoom).emit('systemMessage', {
          room: socket.currentRoom,
          text: `${socket.user.username} disconnected`,
          timestamp: new Date().toISOString(),
        });
      }
    });
  });
}

module.exports = setupChatSocket;

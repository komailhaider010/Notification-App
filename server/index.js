const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose'); // 1. Import Mongoose

const app = express();
app.use(cors());

// 2. Connect to MongoDB (Replace with your actual URI if using Atlas)
mongoose.connect('mongodb://127.0.0.1:27017/notification_db')
  .then(() => console.log("MongoDB Connected"))
  .catch(err => console.log("DB Connection Error:", err));

const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173", 
    methods: ["GET", "POST"]
  }
});

const User = require('./userModel');

io.on('connection', (socket) => {
  console.log(`New connection: ${socket.id}`);

  socket.on("login", async (username) => {
    try {
      // Find or Create User and update their active socket ID
      await User.findOneAndUpdate(
        { username },
        { isOnline: true, socketId: socket.id },
        { new: true, upsert: true }
      );

      // Fetch and broadcast the updated online list to EVERYONE
      const allOnlineUsers = await User.find({ isOnline: true });
      io.emit("update_user_list", allOnlineUsers);
    } catch (err) {
      console.error("Login Error:", err);
    }
  });

  socket.on("send_private_msg", ({ senderName, receiverSocketId }) => {
    // Targeted emission: Only the person with this socket ID hears it
    io.to(receiverSocketId).emit("get_notification", {
      message: `${senderName} informs you!`
    });
  });

  socket.on("disconnect", async () => {
    try {
      // Find the user by socket ID and set them offline
      await User.findOneAndUpdate({ socketId: socket.id }, { isOnline: false, socketId: "" });
      
      // Update everyone's list so the person disappears from the UI
      const allOnlineUsers = await User.find({ isOnline: true });
      io.emit("update_user_list", allOnlineUsers);
      console.log(`User disconnected: ${socket.id}`);
    } catch (err) {
      console.error("Disconnect Error:", err);
    }
  });
});

server.listen(3001, () => {
  console.log("SERVER IS RUNNING ON PORT 3001");
});
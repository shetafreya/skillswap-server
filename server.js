const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");
const Message = require("./models/Message");
const authRoutes = require("./routes/authRoutes");
const messageRoutes = require("./routes/messageRoutes");

dotenv.config();

const app = express();
app.use(cors({ origin: "http://localhost:3000" }));
app.use(express.json());

// ✅ MongoDB Connect
mongoose.connect(process.env.MONGO_URI || "mongodb://localhost:27017/skillswap")
  .then(() => console.log("MongoDB Connected ✅"))
  .catch((err) => console.log("MongoDB Error:", err));

// ✅ Routes
app.use("/api/auth", authRoutes);
app.use("/api/messages", messageRoutes);

// ✅ User by ID
app.get("/api/auth/user/:id", async (req, res) => {
  try {
    const User = require("./models/User");
    const user = await User.findById(req.params.id)
      .select("name email avatar skillsTeach skillsLearn");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ All users (Matches page mate)
app.get("/api/auth/users", async (req, res) => {
  try {
    const User = require("./models/User");
    const currentUserId = req.query.exclude;
    const users = await User.find(
      currentUserId ? { _id: { $ne: currentUserId } } : {}
    ).select("name email avatar skillsTeach skillsLearn");
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ✅ Socket.io
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "http://localhost:3000", methods: ["GET", "POST"] }
});

const onlineUsers = {};
const getRoomId = (id1, id2) => [id1, id2].sort().join("_");

io.on("connection", (socket) => {

  socket.on("user:join", (userId) => {
    onlineUsers[userId] = socket.id;
    io.emit("users:online", Object.keys(onlineUsers));
    console.log(`User joined: ${userId}`);
  });

  socket.on("message:send", async ({ toUserId, fromUserId, text }) => {
    try {
      const roomId = getRoomId(fromUserId, toUserId);
      const message = await Message.create({
        roomId, senderId: fromUserId, receiverId: toUserId, text
      });
      socket.emit("message:receive", message);
      const toSocketId = onlineUsers[toUserId];
      if (toSocketId) io.to(toSocketId).emit("message:receive", message);
    } catch (err) {
      console.error("Message send error:", err);
    }
  });

  socket.on("message:edit", async ({ messageId, newText, toUserId }) => {
    try {
      const updated = await Message.findByIdAndUpdate(
        messageId,
        { text: newText, isEdited: true },
        { new: true }
      );
      socket.emit("message:updated", updated);
      const toSocketId = onlineUsers[toUserId];
      if (toSocketId) io.to(toSocketId).emit("message:updated", updated);
    } catch (err) {
      console.error("Message edit error:", err);
    }
  });

  socket.on("message:delete", async ({ messageId, toUserId }) => {
    try {
      await Message.findByIdAndUpdate(messageId, { isDeleted: true });
      socket.emit("message:deleted", { messageId });
      const toSocketId = onlineUsers[toUserId];
      if (toSocketId) io.to(toSocketId).emit("message:deleted", { messageId });
    } catch (err) {
      console.error("Message delete error:", err);
    }
  });

  // ✅ WebRTC Calls
  socket.on("call:initiate", ({ toUserId, fromUserId, signal, callType }) => {
    const toSocketId = onlineUsers[toUserId];
    if (toSocketId) io.to(toSocketId).emit("call:incoming", { fromUserId, signal, callType });
  });

  socket.on("call:accepted", ({ toUserId, signal }) => {
    const toSocketId = onlineUsers[toUserId];
    if (toSocketId) io.to(toSocketId).emit("call:accepted", { signal });
  });

  socket.on("call:rejected", ({ toUserId }) => {
    const toSocketId = onlineUsers[toUserId];
    if (toSocketId) io.to(toSocketId).emit("call:rejected");
  });

  socket.on("call:end", ({ toUserId }) => {
    const toSocketId = onlineUsers[toUserId];
    if (toSocketId) io.to(toSocketId).emit("call:ended");
  });

  socket.on("disconnect", () => {
    const userId = Object.keys(onlineUsers).find(
      (key) => onlineUsers[key] === socket.id
    );
    if (userId) {
      delete onlineUsers[userId];
      io.emit("users:online", Object.keys(onlineUsers));
      console.log(`User disconnected: ${userId}`);
    }
  });
});

server.listen(process.env.PORT || 5000, () =>
  console.log(`Server running on port ${process.env.PORT || 5000} ✅`)
);
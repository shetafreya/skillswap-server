const express = require("express");
const router = express.Router();
const Message = require("../models/Message");

const getRoomId = (id1, id2) => [id1, id2].sort().join("_");

// Previous messages
router.get("/:userId1/:userId2", async (req, res) => {
  const { userId1, userId2 } = req.params;
  const roomId = getRoomId(userId1, userId2);
  const messages = await Message.find({ roomId }).sort({ createdAt: 1 });
  res.json(messages);
});

module.exports = router;
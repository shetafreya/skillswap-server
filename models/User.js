const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  skillsTeach: [String],
  skillsLearn: [String],
  avatar: { type: String, default: "" },
  createdAt: { type: Date, default: Date.now }
});

// ✅ Pre hook bilkul nahi — controller ma hash karie chhe
module.exports = mongoose.model("User", userSchema);
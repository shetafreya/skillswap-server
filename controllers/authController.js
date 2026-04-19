const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

// Register
exports.register = async (req, res) => {
  try {
    const { name, email, password, skillsTeach, skillsLearn } = req.body;

    // ✅ Pehla check karo
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Badha fields jaruri chhe" });
    }

    const exists = await User.findOne({ email });
    if (exists) {
      return res.status(400).json({ message: "Email already registered chhe" });
    }

    // ✅ Password manually hash karo — pre hook ni jagye
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      skillsTeach: skillsTeach ? skillsTeach.split(",").map(s => s.trim()) : [],
      skillsLearn: skillsLearn ? skillsLearn.split(",").map(s => s.trim()) : []
    });

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (err) {
    console.error("Register error:", err); // ✅ Server terminal ma error dikhshe
    res.status(500).json({ message: err.message });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email ane password jaruri chhe" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ message: "User found nathi" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Password galat chhe" });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email
      }
    });

  } catch (err) {
    console.error("Login error:", err);
    res.status(500).json({ message: err.message });
  }
};
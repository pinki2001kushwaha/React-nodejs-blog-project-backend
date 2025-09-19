// routes/auth.js
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const formatResponse = require('../utils/formatResponse'); // <- path adjust karo
require('dotenv').config();

const router = express.Router();

// Register
// Register
router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Email and password required"));
    }


    const passwordRegex =
      /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    if (!passwordRegex.test(password)) {
      return res.status(400).json(
        formatResponse(
          400,
          "ERROR",
          "Password must include at least one uppercase letter, one lowercase letter, one number, and one special character"
        )
      );
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Email already in use"));
    }

    const salt = await bcrypt.genSalt(10);
    const hash = await bcrypt.hash(password, salt);

    const user = new User({ name, email, password: hash });
    await user.save();

    return res
      .status(201)
      .json(
        formatResponse(201, "SUCCESS", "User registered successfully", {
          id: user._id,
          name: user.name,
          email: user.email,
        })
      );
  } catch (err) {
    console.error(err);

    if (err.name === "ValidationError") {
      const messages = Object.values(err.errors).map((val) => val.message);
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", messages[0]));
    }

    if (err.code === 11000) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Email already exists"));
    }

    return res
      .status(500)
      .json(formatResponse(500, "ERROR", "Server error"));
  }
});

// Login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Email and password required"));
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Invalid credentials"));
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res
        .status(400)
        .json(formatResponse(400, "ERROR", "Invalid credentials"));
    }

    const payload = { id: user._id, email: user.email };
    const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

    return res.json(
      formatResponse(200, "SUCCESS", "Login successful", {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
        },
      })
    );
  } catch (err) {
    console.error(err);
    return res
      .status(500)
      .json(formatResponse(500, "ERROR", "Server error"));
  }
});

module.exports = router;

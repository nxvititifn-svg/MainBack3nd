const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Trip = require('../models/Trip');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'ყველა ველი სავალდებულოა' });
    }
    if (name.trim().length < 2) {
      return res.status(400).json({ error: 'სახელი მინიმუმ 2 სიმბოლო უნდა იყოს' });
    }
    if (!email.includes('@')) {
      return res.status(400).json({ error: 'მიუთითეთ სწორი ელფოსტა' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'პაროლი მინიმუმ 6 სიმბოლო უნდა იყოს' });
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({ error: 'ამ ელფოსტით მომხმარებელი უკვე არსებობს' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
    });

    const token = jwt.sign(
      { userId: user._id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.status(201).json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'რეგისტრაცია ვერ მოხერხდა' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'შეიყვანეთ ელფოსტა და პაროლი' });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(401).json({ error: 'არასწორი ელფოსტა ან პაროლი' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ error: 'არასწორი ელფოსტა ან პაროლი' });
    }

    const token = jwt.sign(
      { userId: user._id, email: user.email, name: user.name },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    res.json({
      token,
      user: { id: user._id, name: user.name, email: user.email },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'შესვლა ვერ მოხერხდა' });
  }
});

// GET /api/auth/me (protected)
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId).select('-passwordHash');
    if (!user) {
      return res.status(404).json({ error: 'მომხმარებელი ვერ მოიძებნა' });
    }
    res.json({ user: { id: user._id, name: user.name, email: user.email } });
  } catch (err) {
    res.status(500).json({ error: 'მონაცემების მიღება ვერ მოხერხდა' });
  }
});

// DELETE /api/auth/me — Delete the logged-in user's account and saved trips (protected)
router.delete('/me', auth, async (req, res) => {
  try {
    const user = await User.findByIdAndDelete(req.user.userId);
    if (!user) {
      return res.status(404).json({ error: 'მომხმარებელი ვერ მოიძებნა' });
    }
    await Trip.deleteMany({ userId: req.user.userId });
    res.json({ message: 'ანგარიში და შენახული მარშრუტები წაიშალა' });
  } catch (err) {
    console.error('Delete account error:', err);
    res.status(500).json({ error: 'ანგარიშის წაშლა ვერ მოხერხდა' });
  }
});

module.exports = router;

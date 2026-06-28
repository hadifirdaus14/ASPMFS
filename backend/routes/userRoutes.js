const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { protect, admin } = require('../middleware/authMiddleware'); 

// --- HELPER FUNCTION ---
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

// --- PUBLIC ROUTES (No token needed) ---

// @route   POST /api/users/register
router.post('/register', async (req, res) => {
  try {
    const { name, username, email, password, role, matricNumber } = req.body;

    // Check if user already exists by email OR username
    const userExists = await User.findOne({ 
      $or: [{ email }, { username }] 
    });
    
    if (userExists) return res.status(400).json({ message: 'User or Email already exists' });
    
    const user = await User.create({ name, username, email, password, role, matricNumber });
    
    if (user) {
      res.status(201).json({ 
        _id: user._id, 
        name: user.name, 
        username: user.username, 
        email: user.email, 
        role: user.role, 
        token: generateToken(user._id) 
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) { res.status(500).json({ message: 'Server Error', error: error.message }); }
});

// @route   POST /api/users/login
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await User.findOne({ username });

    if (user && (await user.matchPassword(password))) {
      res.json({ _id: user._id, name: user.name, username: user.username, role: user.role, token: generateToken(user._id) });
    } else {
      res.status(401).json({ message: 'Invalid username or password' });
    }
  } catch (error) { res.status(500).json({ message: 'Server Error', error: error.message }); }
});


// --- PROTECTED ADMIN ROUTES (Token AND Admin role needed) ---

// @route   GET /api/users
// @desc    Get all users
router.get('/', protect, admin, async (req, res) => {
  try {
    const users = await User.find({}).select('-password'); 
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   DELETE /api/users/:id
// @desc    Delete a user
router.delete('/:id', protect, admin, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (user) {
      await User.findByIdAndDelete(req.params.id);
      res.json({ message: 'User removed successfully' });
    } else {
      res.status(404).json({ message: 'User not found' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error' });
  }
});

// @route   POST /api/users/admin-create
// @desc    Silently create a new user (Admin Only)
router.post('/admin-create', protect, async (req, res) => {
  try {
    if (req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Only admins can create users.' });
    }

    const { name, email, username, password, role, matricNumber } = req.body;

    const userExists = await User.findOne({ $or: [{ email }, { username }] });
    if (userExists) {
      return res.status(400).json({ message: 'User with that email or username already exists' });
    }

    const user = await User.create({
      name,
      email,
      username,
      password,
      role,
      matricNumber 
    });

    if (user) {
      res.status(201).json({
        _id: user._id,
        name: user.name,
        email: user.email,
        username: user.username,
        role: user.role,
        matricNumber: user.matricNumber
      });
    } else {
      res.status(400).json({ message: 'Invalid user data' });
    }
  } catch (error) {
    res.status(500).json({ message: 'Server Error', error: error.message });
  }
});

module.exports = router;
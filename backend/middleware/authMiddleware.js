const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Checkpoint 1: Is the user logged in?
const protect = async (req, res, next) => {
  let token;

  // Check if the request has an authorization header starting with "Bearer"
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Extract the token from the header (Format: "Bearer <token>")
      token = req.headers.authorization.split(' ')[1];

      // Decode and verify the token using your secret key
      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      // Find the user in the database (excluding the password) and attach it to the request
      req.user = await User.findById(decoded.id).select('-password');

      next(); // Move on to the next function/route
    } catch (error) {
      res.status(401).json({ message: 'Not authorized, token failed' });
    }
  }

  if (!token) {
    res.status(401).json({ message: 'Not authorized, no token' });
  }
};

// Checkpoint 2: Is the user an Admin?
const admin = (req, res, next) => {
  if (req.user && req.user.role === 'Admin') {
    next(); // User is an admin, proceed
  } else {
    res.status(403).json({ message: 'Not authorized as an Admin' });
  }
};

module.exports = { protect, admin };
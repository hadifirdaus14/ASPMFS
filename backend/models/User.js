const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true 
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['Student', 'Lecturer', 'Admin'], // Restricts roles to exactly these three
    required: true
  },
  // Optional fields depending on the role
  matricNumber: {
    type: String,
    required: function() { return this.role === 'Student'; } // Only required if the user is a student
  }
}, { timestamps: true }); // Automatically adds createdAt and updatedAt dates

// Pre-save hook to hash the password before saving to MongoDB
UserSchema.pre('save', async function() {
  // If the password hasn't been modified, skip hashing
  if (!this.isModified('password')) {
    return;
  }
  
  // Generate a salt and hash the password
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Method to compare entered password with the hashed password in the database
UserSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
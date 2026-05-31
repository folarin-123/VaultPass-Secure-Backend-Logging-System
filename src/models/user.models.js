const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const logSchema = new mongoose.Schema(
  {
    action: String,
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    email: String,
    ipAddress: String,
    details: Object,
  },
  { timestamps: true }
);

const userSchema = new mongoose.Schema(
  {
    fullName: { 
      type: String, 
      required: true, 
       },
  
       email: { 
        type: String, 
        required: true, 
        unique: true, 
        
      },
    password: { 
      type: String, 
     
      required: true,
     
      },
    role: {
       type: String,
       enum: ['user', 'moderator', 'admin'],
        default: 'user' },

        
    failedLoginAttempts: { type: Number,
       default: 0 },
    lastFailedAt: Date,
    lockUntil: Date,
  },
  { timestamps: true }
);

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.comparePassword = function (password) {
  return bcrypt.compare(password, this.password);
};

userSchema.methods.isLocked = function () {
  return this.lockUntil && this.lockUntil > Date.now();
};

userSchema.methods.recordFailedLogin = function () {
  const now = Date.now();
  const TEN_MINUTES = 10 * 60 * 1000;
  const FIFTEEN_MINUTES = 15 * 60 * 1000;

  if (!this.lastFailedAt || now - this.lastFailedAt > TEN_MINUTES) {
    this.failedLoginAttempts = 1;
  } else {
    this.failedLoginAttempts += 1;
  }

  this.lastFailedAt = new Date(now);
  if (this.failedLoginAttempts >= 5) {
    this.lockUntil = new Date(now + FIFTEEN_MINUTES);
  }
};

userSchema.methods.resetLoginState = function () {
  this.failedLoginAttempts = 0;
  this.lastFailedAt = null;
  this.lockUntil = null;
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.__v;
  return obj;
};

const User = mongoose.model('User', userSchema);
const Log = mongoose.model('Log', logSchema);

module.exports = { User, Log };

const jwt = require('jsonwebtoken');
const { User } = require('../models/user.models');
const { createLog } = require('../middleware/isAuthentication');

const createToken = (userId) => jwt.sign({ id: userId }, process.env.JWT_SECRET, {
  expiresIn: process.env.JWT_EXPIRES_IN || '1h',
});

const register = async (req, res, next) => {
  try {
    const { fullName, email, password, role } = req.body;
    if (!fullName || !email || !password || !role) {
      return res.status(400).json({ message: 'All fields are required.' });
    }

    if (!['user', 'moderator', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Role must be user, moderator, or admin.' });
    }

    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(400).json({ message: 'Email already exists.' });
    }

    const user = await User.create({ fullName, email, password, role });
    res.status(201).json({ token: createToken(user._id), user: user.toJSON() });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const ipAddress = req.ip || req.connection.remoteAddress;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }

    const user = await User.findOne({ email });
    if (!user) {
      await createLog('failed_login', null, ipAddress, { email });
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (user.isLocked()) {
      await createLog('failed_login', user._id, ipAddress, { email, reason: 'account locked' });
      return res.status(403).json({ message: 'Account locked. Try again later.' });
    }

    const validPassword = await user.comparePassword(password);
    if (!validPassword) {
      user.recordFailedLogin();
      await user.save();
      await createLog('failed_login', user._id, ipAddress, { email });
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    user.resetLoginState();
    await user.save();
    res.json({ token: createToken(user._id), user: user.toJSON() });
  } catch (error) {
    next(error);
  }
};

const getProfile = (req, res) => {
  res.json({ user: req.user });
};

const getReports = (req, res) => {
  res.json({ message: 'Access granted to moderator reports.', user: req.user });
};

const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (req.user._id.toString() === id) {
      return res.status(400).json({ message: 'Admins cannot delete themselves.' });
    }

    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    await targetUser.deleteOne();
    await createLog('deleted_account', req.user._id, req.ip || req.connection.remoteAddress, {
      targetUserId: targetUser._id,
      targetEmail: targetUser.email,
    });

    res.json({ message: 'User deleted successfully.' });
  } catch (error) {
    next(error);
  }
};

const promoteUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const targetUser = await User.findById(id);
    if (!targetUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    if (targetUser.role === 'admin') {
      return res.status(400).json({ message: 'Cannot promote another admin.' });
    }

    if (targetUser.role === 'moderator') {
      return res.status(400).json({ message: 'User is already a moderator.' });
    }

    targetUser.role = 'moderator';
    await targetUser.save();
    await createLog('promote_user', req.user._id, req.ip || req.connection.remoteAddress, {
      targetUserId: targetUser._id,
      newRole: targetUser.role,
    });

    res.json({ message: 'User promoted to moderator.', user: targetUser.toJSON() });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  register,
  login,
  getProfile,
  getReports,
  deleteUser,
  promoteUser,
};

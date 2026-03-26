const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const { sendEmail } = require('../config/mailer');

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRES_IN });

exports.signup = async (req, res) => {
  try {
    const { fullName, username, email, password } = req.body;
    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists) return res.status(400).json({ success: false, message: exists.email === email ? 'Email already in use' : 'Username taken' });
    const verifyToken = crypto.randomBytes(32).toString('hex');
    const user = await User.create({ fullName, username, email, password, verifyToken, verifyTokenExpiry: Date.now() + 24 * 60 * 60 * 1000 });
    await sendEmail({ to: email, subject: 'Verify your Nexus Chat account', html: `<h2>Welcome to Nexus Chat!</h2><p>Click <a href="${process.env.CLIENT_URL}/verify-email/${verifyToken}">here</a> to verify your email.</p>` });
    res.status(201).json({ success: true, message: 'Account created! Please verify your email.', token: generateToken(user._id), user: user.toSafeObject() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) return res.status(401).json({ success: false, message: 'Invalid email or password' });
    user.isOnline = true; user.lastSeen = new Date(); await user.save({ validateBeforeSave: false });
    res.json({ success: true, token: generateToken(user._id), user: user.toSafeObject() });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.logout = async (req, res) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { isOnline: false, lastSeen: new Date() });
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.verifyEmail = async (req, res) => {
  try {
    const user = await User.findOne({ verifyToken: req.params.token, verifyTokenExpiry: { $gt: Date.now() } });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    user.isVerified = true; user.verifyToken = undefined; user.verifyTokenExpiry = undefined;
    await user.save({ validateBeforeSave: false });
    res.json({ success: true, message: 'Email verified successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.forgotPassword = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) return res.status(404).json({ success: false, message: 'No account with that email' });
    const resetToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = resetToken; user.resetPasswordExpiry = Date.now() + 60 * 60 * 1000;
    await user.save({ validateBeforeSave: false });
    await sendEmail({ to: user.email, subject: 'Reset your Nexus Chat password', html: `<p>Reset your password: <a href="${process.env.CLIENT_URL}/reset-password/${resetToken}">Click here</a> (expires in 1 hour)</p>` });
    res.json({ success: true, message: 'Password reset email sent!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.resetPassword = async (req, res) => {
  try {
    const user = await User.findOne({ resetPasswordToken: req.params.token, resetPasswordExpiry: { $gt: Date.now() } });
    if (!user) return res.status(400).json({ success: false, message: 'Invalid or expired token' });
    user.password = req.body.password; user.resetPasswordToken = undefined; user.resetPasswordExpiry = undefined;
    await user.save();
    res.json({ success: true, message: 'Password reset successfully!' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

exports.getMe = async (req, res) => {
  res.json({ success: true, user: req.user });
};

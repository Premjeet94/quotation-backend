import User from '../models/User.js';
import bcrypt from 'bcrypt';
import generateToken from '../utils/generateToken.js';

// @desc    Auth user & get token
// @route   POST /auth/login
// @access  Public
export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Check for user email
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    if (!user.isActive) {
      return res.status(401).json({ message: 'Account is inactive' });
    }

    // Check password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    res.json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      officeAddress: user.officeAddress,
      token: generateToken(user._id),
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Logout user / clear token logic
// @route   POST /auth/logout
// @access  Public
export const logout = (req, res) => {
  // Clear token on client side
  res.json({ message: 'Logged out successfully' });
};

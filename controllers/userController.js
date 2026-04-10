import User from '../models/User.js';
import bcrypt from 'bcrypt';

// @desc    Get current logged in user details
// @route   GET /users/me
// @access  Private
export const getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user);
  } catch (error) {
    next(error);
  }
};

// @desc    Create a new user (admin only)
// @route   POST /users
// @access  Private/Admin
export const createUser = async (req, res, next) => {
  try {
    if (!req.body?.name || !req.body?.email || !req.body?.password) {
      return res.status(400).json({ message: 'Name, email, and password are required' });
    }

    const { name, email, password, role, phone, officeAddress } = req.body;

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: 'User already exists' });
    }

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || 'sales',
      phone: phone || '',
      officeAddress: officeAddress || '',
    });

    res.status(201).json({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone,
      officeAddress: user.officeAddress,
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update a user details (admin only)
// @route   PUT /users/:id
// @access  Private/Admin
export const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    const { name, email, phone, officeAddress, role, isActive } = req.body;

    // Prevent password changes via this route
    if (req.body.password !== undefined) {
      return res.status(400).json({ success: false, message: 'Password cannot be updated via this endpoint' });
    }

    // Validate name is not empty if provided
    if (name !== undefined && !name.trim()) {
      return res.status(400).json({ success: false, message: 'Name cannot be empty' });
    }

    // Normalize and validate email if provided
    if (email !== undefined) {
      const normalizedEmail = email.toLowerCase().trim();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({ success: false, message: 'Invalid email format' });
      }
      // Check if email is already taken by another user
      const existing = await User.findOne({ email: normalizedEmail });
      if (existing && existing._id.toString() !== req.params.id) {
        return res.status(400).json({ success: false, message: 'Email already in use' });
      }
      user.email = normalizedEmail;
    }

    // Validate role
    if (role !== undefined) {
      if (!['admin', 'sales'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Role must be admin or sales' });
      }
      if (role === 'admin' && req.user.role !== 'admin') {
        return res.status(403).json({ success: false, message: 'Only admins can assign the admin role' });
      }
      user.role = role;
    }

    if (name !== undefined) user.name = name.trim();
    if (phone !== undefined) user.phone = phone;
    if (officeAddress !== undefined) user.officeAddress = officeAddress;
    if (isActive !== undefined) user.isActive = isActive;

    const updatedUser = await user.save();

    res.json({
      success: true,
      message: 'User updated successfully',
      data: {
        _id: updatedUser._id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        phone: updatedUser.phone,
        officeAddress: updatedUser.officeAddress,
        isActive: updatedUser.isActive
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all users (admin only)
// @route   GET /users
// @access  Private/Admin
export const getUsers = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 50;
    const skip = (page - 1) * limit;

    const users = await User.find({}).select('-password')
      .skip(skip)
      .limit(limit)
      .sort({ createdAt: -1 });

    const total = await User.countDocuments();

    res.json({ users, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user (admin only)
// @route   DELETE /users/:id
// @access  Private/Admin
export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Prevent deleting any admin account
    if (user.role === 'admin') {
      return res.status(403).json({ success: false, message: 'Admin accounts cannot be deleted' });
    }

    // Prevent self-deletion
    if (req.user.id === req.params.id) {
      return res.status(403).json({ success: false, message: 'You cannot delete your own account' });
    }

    await User.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: `User ${user.name} deleted successfully` });
  } catch (error) {
    next(error);
  }
};

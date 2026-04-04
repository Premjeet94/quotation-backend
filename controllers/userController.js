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
      return res.status(404).json({ message: 'User not found' });
    }

    // Prevent making a user admin or changing role unless specified explicitly if needed later. 
    // Here we just allow updating basic profile details + role status
    const { name, phone, officeAddress, role, isActive } = req.body;

    user.name = name || user.name;
    user.phone = phone !== undefined ? phone : user.phone;
    user.officeAddress = officeAddress !== undefined ? officeAddress : user.officeAddress;
    user.role = role || user.role;
    user.isActive = isActive !== undefined ? isActive : user.isActive;

    // Optional: password update logic could go here or in a separate route

    const updatedUser = await user.save();

    res.json({
      _id: updatedUser._id,
      name: updatedUser.name,
      email: updatedUser.email,
      role: updatedUser.role,
      phone: updatedUser.phone,
      officeAddress: updatedUser.officeAddress,
      isActive: updatedUser.isActive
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
      const users = await User.find({});
      res.json(users);
    } catch (error) {
      next(error);
    }
  };

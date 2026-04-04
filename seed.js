import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt';
import User from './models/User.js';
import connectDB from './config/db.js';

dotenv.config();

const seedAdmin = async () => {
  try {
    await connectDB();

    const adminEmail = 'admin@quotationapp.com';

    const existingAdmin = await User.findOne({ email: adminEmail });
    if (existingAdmin) {
      console.log('Admin user already exists!');
      process.exit(0);
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('admin123', salt);

    const admin = await User.create({
      name: 'System Admin',
      email: adminEmail,
      password: hashedPassword,
      role: 'admin',
      phone: '123-456-7890',
      officeAddress: 'HQ',
    });

    console.log(`Admin created successfully! Email: ${admin.email}, Password: admin123`);

    // Create a few sales users
    const salesUsers = [
        { name: 'John Doe', email: 'john@quotationapp.com', phone: '+91 9876543210', officeAddress: 'Delhi Office' },
        { name: 'Jane Smith', email: 'jane@quotationapp.com', phone: '+91 8765432109', officeAddress: 'Mumbai Office' }
    ];

    for (const u of salesUsers) {
        await User.create({
            ...u,
            password: hashedPassword,
            role: 'sales'
        });
        console.log(`Sales user created: ${u.email}`);
    }

    process.exit(0);
  } catch (error) {
    console.error(`Error with seeding: ${error.message}`);
    process.exit(1);
  }
};

seedAdmin();

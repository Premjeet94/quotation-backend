import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from '../models/User.js';
import LocationPricing from '../models/LocationPricing.js';
import Quotation from '../models/Quotation.js';
import connectDB from '../config/db.js';

dotenv.config();

const runTests = async () => {
  try {
    await connectDB();
    console.log('--- TEST START ---');

    // 1. Get/Create Test Admin
    let admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      console.log('Creating test admin...');
      admin = await User.create({
        name: 'Test Admin',
        email: `admin_${Date.now()}@test.com`,
        password: 'password123',
        role: 'admin'
      });
    }
    console.log(`Admin ID: ${admin._id}`);

    // 2. Get/Create Test Location
    let location = await LocationPricing.findOne({ cityName: 'ahmedabad' });
    if (!location) {
      console.log('Creating test location...');
      location = await LocationPricing.create({
        cityName: 'ahmedabad',
        officeAddress: '123 Test St, Ahmedabad, Gujarat 380001, India',
        brPrice: 5000,
        pincode: '380001',
        createdBy: admin._id
      });
    }
    console.log(`Location ID: ${location._id} (Base Price: ${location.brPrice})`);

    // 3. Test Quotation Model Hook (Total Amount Calculation)
    console.log('Testing Quotation Model Hook...');
    const testQuotation = new Quotation({
      quotationNo: `TEST-${Date.now()}`,
      clientName: 'Test Client',
      clientCompany: 'Test Co',
      clientEmail: 'client@test.com',
      clientMobile: '+919999999999',
      consultantId: admin._id,
      consultantName: admin.name,
      consultantPhone: admin.phone || '000000',
      consultantEmail: admin.email,
      createdBy: admin._id,
      items: [
        {
          locationId: location._id,
          cityName: location.cityName,
          officeAddress: location.officeAddress,
          brPrice: location.brPrice,
          discount: { type: 'flat', value: 500 },
          finalPrice: 4500,
          quantity: 2
        }
      ]
    });

    await testQuotation.save();
    console.log(`Quotation Created: ${testQuotation.quotationNo}`);
    console.log(`Total Amount: ${testQuotation.totalAmount} (Expected: 9000)`);

    if (testQuotation.totalAmount === 9000) {
      console.log('✅ PASS: Total amount calculation correct.');
    } else {
      console.error('❌ FAIL: Total amount calculation incorrect.');
    }

    // 4. Test Discount Validation Logic (Model Level)
    console.log('Testing Discount Validation...');
    const isValid = location.validateDiscount(1000); // 1000 < 5000
    const isInvalid = location.validateDiscount(6000); // 6000 > 5000

    if (isValid && !isInvalid) {
      console.log('✅ PASS: Discount validation logic correct.');
    } else {
      console.error('❌ FAIL: Discount validation logic incorrect.');
    }

    console.log('--- TEST COMPLETE ---');
    process.exit(0);
  } catch (error) {
    console.error(`--- TEST ERROR ---\n${error.message}`);
    process.exit(1);
  }
};

runTests();

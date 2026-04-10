/**
 * deleteLocations.js
 * Wipes all records in the LocationPricing collection.
 */
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import LocationPricing from '../models/LocationPricing.js';

dotenv.config();

const run = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('✔ Connected to MongoDB');
        
        const count = await LocationPricing.countDocuments();
        console.log(`🗑  Deleting ${count} location records...`);
        
        await LocationPricing.deleteMany({});
        console.log('✔ All locations deleted.');
        
        await mongoose.disconnect();
    } catch (err) {
        console.error('✖ Cleanup failed:', err.message);
        process.exit(1);
    }
};

run();

import mongoose from 'mongoose';
import dotenv from 'dotenv';

dotenv.config();

const clean = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    try {
      await mongoose.connection.dropCollection('locationpricings');
      console.log('Dropped locationpricings collection.');
    } catch (err) {
      if (err.code === 26) {
        console.log('Collection does not exist, nothing to drop.');
      } else {
        throw err;
      }
    }
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

clean();

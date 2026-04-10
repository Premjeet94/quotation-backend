import mongoose from 'mongoose';
import dotenv from 'dotenv';
import User from './models/User.js';
import LocationPricing from './models/LocationPricing.js';
import connectDB from './config/db.js';

dotenv.config();

const locationsData = [
  {
    "Task Name": "Workzone - Ahmedabad",
    "Address (short text)": "World Trade Tower, Makarba, Ahmedabad, Gujarat 380051, India",
    "GST Plan - Pricing  (currency)": 13000,
    "Location (labels)": "[Ahmedabad]"
  },
  {
    "Task Name": "Task Alley Rentals LLP",
    "Address (short text)": "2HV6+3MX, Maganbhai Barot Marg, Navrangpura, Ahmedabad, Gujarat 380009, India",
    "GST Plan - Pricing  (currency)": 14000,
    "Location (labels)": "[Ahmedabad]"
  },
  {
    "Task Name": "Sweet Spot Spaces",
    "Address (short text)": "Office No 4-D fourth, Vardaan Complex, Navrangpura, Ahmedabad, Gujarat 380009, India",
    "GST Plan - Pricing  (currency)": 14000,
    "Location (labels)": "[Ahmedabad]"
  },
  {
    "Task Name": "RegisterKaro",
    "Address (short text)": "Block-A, 606 Prahladnagar Trade Center, Vejalpur, Ahmedabad, Gujarat, 380051",
    "GST Plan - Pricing  (currency)": 11000,
    "Location (labels)": "[Ahmedabad]"
  },
  {
    "Task Name": "IndiraNagar - Aspire Coworks",
    "Address (short text)": "17, 7th Main Rd, Indira Nagar II Stage, Indiranagar, Bengaluru, Karnataka 560038, India",
    "GST Plan - Pricing  (currency)": 10000,
    "Location (labels)": "[Bangalore]"
  },
  {
    "Task Name": "Koramangala - Aspire Coworks",
    "Address (short text)": "2nd & 3rd Floor, Balaji Arcade, Koramangala, Bengaluru, Karnataka 560095, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Bangalore]"
  },
  {
    "Task Name": "EcoSpace - Hebbal, HMT Layout",
    "Address (short text)": "No,33, 4th Floor, 1st Main, CBI Main Rd, Ganganagar, Bengaluru, Karnataka 560032, India",
    "GST Plan - Pricing  (currency)": 10000,
    "Location (labels)": "[Bangalore]"
  },
  {
    "Task Name": "Laksh Space - Hebbal, HMT layout",
    "Address (short text)": "No,33, 1st Floor, 1st Main, CBI Main Rd, Ganganagar, Bengaluru, Karnataka 560032, India",
    "GST Plan - Pricing  (currency)": 10000,
    "Location (labels)": "[Bangalore]"
  },
  {
    "Task Name": "RegisterKaro",
    "Address (short text)": "Unit 101, Oxford Towers, No. 139 Old Airport Road, Bengaluru-560008",
    "GST Plan - Pricing  (currency)": 10000,
    "Location (labels)": "[Bangalore]"
  },
  {
    "Task Name": "WorkYard CWS",
    "Address (short text)": "Plot No 337, Phase, 2, Industrial Area Phase II, Chandigarh, 160002, India",
    "GST Plan - Pricing  (currency)": 16000,
    "Location (labels)": "[Chandigarh]"
  },
  {
    "Task Name": "Senate Space",
    "Address (short text)": "W-126, 3rd Floor, 3rd Ave, Anna Nagar, Chennai, Tamil Nadu 600040, India",
    "GST Plan - Pricing  (currency)": 14000,
    "Location (labels)": "[Chennai]"
  },
  {
    "Task Name": "WBB Office",
    "Address (short text)": "Room no 1 No. 19, Metro Station, Anna Salai, Nandanam, Chennai, Tamil Nadu 600015, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Chennai]"
  },
  {
    "Task Name": "Qube Spaces",
    "Address (short text)": "QUBE, 97, TP Nagar Rd, Korba, Transport Nagar, Chhattisgarh 495677, India",
    "GST Plan - Pricing  (currency)": 16000,
    "Location (labels)": "[Chhattisgarh]"
  },
  {
    "Task Name": "Stirring Minds",
    "Address (short text)": "Kundan Mansion, 2-A/3, Asaf Ali Rd, Turkman Gate, New Delhi, Delhi, 110002, India",
    "GST Plan - Pricing  (currency)": 9600,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "CP Alt F",
    "Address (short text)": "J6JF+53C, Connaught Lane, Barakhamba, New Delhi, Delhi 110001, India",
    "GST Plan - Pricing  (currency)": 32000,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "Vision Cowork",
    "Address (short text)": "Lower Ground Floor, Saket Salcon, District Centre, Sector 6, Pushp Vihar, New Delhi, Delhi 110017, India",
    "GST Plan - Pricing  (currency)": 18000,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "Mytime Cowork",
    "Address (short text)": "55 Lane-2, Westend Marg, Saket, New Delhi, Delhi 110030, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "Okhla Alt F",
    "Address (short text)": "101, NH-19, CRRI, Ishwar Nagar, Okhla, New Delhi, Delhi 110044, India",
    "GST Plan - Pricing  (currency)": 30000,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "WBB Office",
    "Address (short text)": "Office no. 102, 52A first floor, Block E, Laxmi Nagar, Delhi, 110092, India",
    "GST Plan - Pricing  (currency)": 14000,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "Work & Beyond",
    "Address (short text)": "E-518 first floor Kocchar plaza near Ramphal Chowk dwarka sector 7, Block E, Delhi, 110077, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "Getset Spaces",
    "Address (short text)": "3rd Floor, LMR House, S-16, Block C, Green Park Extension, New Delhi, Delhi 110016, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "Sanogic Coworking Space",
    "Address (short text)": "Unit No. - 111, Plot No. 10, Sector-3, Rohini, New Delhi - 110085",
    "GST Plan - Pricing  (currency)": 14000,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "RegisterKaro",
    "Address (short text)": "808B, DLF Prime Tower, Okhla Phase I, New Delhi, Delhi 110020",
    "GST Plan - Pricing  (currency)": 10000,
    "Location (labels)": "[Delhi]"
  },
  {
    "Task Name": "Infrapro - Sector 44",
    "Address (short text)": "Plot no 4, 2nd floor, Minarch Tower, Sector 44, Gurugram, Haryana 122003, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Gurgaon]"
  },
  {
    "Task Name": "TEAM COWORK- Palm Court - Gurgaon",
    "Address (short text)": "Mehrauli Rd, Gurugram, Haryana 122022, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Gurgaon]"
  },
  {
    "Task Name": "Ghoomakkad",
    "Address (short text)": "V.P.o, Sidhbari, Rakkar, Himachal Pradesh 176057, India",
    "GST Plan - Pricing  (currency)": 13000,
    "Location (labels)": "[Himachal Pradesh]"
  },
  {
    "Task Name": "CS Coworking - GachiBowli",
    "Address (short text)": "Door No. 1-60, A & B, 3rd Floor, Gachibowli, Hyderabad, Telangana 500032, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Hyderabad]"
  },
  {
    "Task Name": "CS Coworking - Whitefield Kondapur",
    "Address (short text)": "Doc Bhavan, Hitech City Rd, Kondapur, Hyderabad, Telangana 500084",
    "GST Plan - Pricing  (currency)": 13000,
    "Location (labels)": "[Hyderabad]"
  },
  {
    "Task Name": "Alt F - Gachibowli",
    "Address (short text)": "Divyasree Orion, Gachibowli, Hyderabad, Telangana 500032",
    "GST Plan - Pricing  (currency)": 25000,
    "Location (labels)": "[Hyderabad]"
  },
  {
    "Task Name": "Jeev Business Solutions",
    "Address (short text)": "548 1, Tonk Rd, Mahaveer Nagar, Jaipur, Rajasthan 302018, India",
    "GST Plan - Pricing  (currency)": 10000,
    "Location (labels)": "[Jaipur]"
  },
  {
    "Task Name": "Qubicle Coworking",
    "Address (short text)": "Plot 334, Sector 1A, Trikuta Nagar, Jammu, Jammu and Kashmir 180012",
    "GST Plan - Pricing  (currency)": 14000,
    "Location (labels)": "[Jammu and Kashmir]"
  },
  {
    "Task Name": "Namdhari Spaces- Ranchi",
    "Address (short text)": "4001, 4th floor, Skyline Complex, Kadru, Ranchi, Jharkhand 834002, India",
    "GST Plan - Pricing  (currency)": 14000,
    "Location (labels)": "[Jharkhand]"
  },
  {
    "Task Name": "Apnayt Coworkers",
    "Address (short text)": "Apnayt Coworker J1-371 RIICO Sangaria, Jodhpur, Rajasthan 342013, India",
    "GST Plan - Pricing  (currency)": 14000,
    "Location (labels)": "[Jodhpur]"
  },
  {
    "Task Name": "Spacehive",
    "Address (short text)": "4263, Anjikathu Rd, Kakkanad, Kochi, Kerala 682037, India",
    "GST Plan - Pricing  (currency)": 13000,
    "Location (labels)": "[Kochi]"
  },
  {
    "Task Name": "WBB Office",
    "Address (short text)": "E 3rd Floor, JC Chamber, Panampilly Nagar, Kochi, Kerala 682036, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Kochi]"
  },
  {
    "Task Name": "Park Street - Workzone",
    "Address (short text)": "7th floor, Om Tower, 32, JL nehru road, Kolkata, West Bengal 700071, India",
    "GST Plan - Pricing  (currency)": 13000,
    "Location (labels)": "[Kolkata]"
  },
  {
    "Task Name": "365Virtualcoworks",
    "Address (short text)": "7th floor, MR 10 Rd, Sukhliya, Indore, Madhya Pradesh 452010",
    "GST Plan - Pricing  (currency)": 8000,
    "Location (labels)": "[Madhya Pradesh]"
  },
  {
    "Task Name": "We Grow Coworks",
    "Address (short text)": "PLOT NO.- 88, 8th Floor, Proxima, Sector 30A, Vashi, Navi Mumbai, Maharashtra 400703, India",
    "GST Plan - Pricing  (currency)": 18000,
    "Location (labels)": "[Mumbai]"
  },
  {
    "Task Name": "Divine Coworking",
    "Address (short text)": "Cosmos gardens, Plot no. 26, Baner, Pune, Maharashtra 411069, India",
    "GST Plan - Pricing  (currency)": 18000,
    "Location (labels)": "[Pune]"
  },
  {
    "Task Name": "Sector 63, Noida - Crystaa",
    "Address (short text)": "63m, C-030, C Block, Sector 63, Noida, Uttar Pradesh 201309, India",
    "GST Plan - Pricing  (currency)": 10000,
    "Location (labels)": "[Noida ]"
  },
  {
    "Task Name": "Workshala- sector 3",
    "Address (short text)": "D-9, Vyapar Marg, Block D, Noida Sector 3, Noida, Uttar Pradesh 201301, India",
    "GST Plan - Pricing  (currency)": 12000,
    "Location (labels)": "[Noida ]"
  },
  {
    "Task Name": "CoSpaces",
    "Address (short text)": "75/1, Shiv Nagar, Araghar, Dalanwala, Dehradun, Uttarakhand 248001, India",
    "GST Plan - Pricing  (currency)": 16000,
    "Location (labels)": "[Uttarakhand]"
  }
];

const seedLocations = async () => {
  try {
    await connectDB();

    const admin = await User.findOne({ role: 'admin' });
    if (!admin) {
      console.log('No admin user found. Create one first using npm run seed (from seed.js).');
      process.exit(1);
    }

    const formattedLocations = [];

    for (const item of locationsData) {
      const address = (item["Address (short text)"] || "").trim();
      let cityName = (item["Location (labels)"] || "").replace(/[\[\]]/g, "").trim().toLowerCase();
      
      const pincodeMatch = address.match(/\b\d{6}\b/);
      const pincode = pincodeMatch ? pincodeMatch[0] : null;

      const stateMatch = address.match(/,\s*([^,]+)\s+\b\d{6}\b/);
      const state = stateMatch ? stateMatch[1].trim() : "unknown";

      const parsedPrice = parseFloat(item["GST Plan - Pricing  (currency)"]);

      // Validation
      if (!cityName || !address || isNaN(parsedPrice) || parsedPrice <= 0 || !pincode) {
        continue; // Skip invalid records
      }

      formattedLocations.push({
        cityName,
        officeAddress: address,
        pricing: {
          mailingPrice: parsedPrice,
          brPrice: parsedPrice,
          gstPrice: parsedPrice
        },
        state,
        pincode,
        createdBy: admin._id,
        isActive: true
      });
    }

    console.log(`Processing ${formattedLocations.length} valid locations...`);

    for (const loc of formattedLocations) {
      console.log(`Upserting: ${loc.cityName} - ${loc.officeAddress}`);
      await LocationPricing.findOneAndUpdate(
        { cityName: loc.cityName, officeAddress: loc.officeAddress },
        { $set: loc },
        { upsert: true, returnDocument: 'after' }
      );
    }

    console.log('Locations seeded successfully!');
    process.exit(0);
  } catch (error) {
    console.error(`Error: ${error.message}`);
    process.exit(1);
  }
};

seedLocations();

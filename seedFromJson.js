/**
 * seedFromJson.js
 * Seeds LocationPricing collection from h.json
 * Run: node seedFromJson.js
 *
 * Skips records missing required fields (address, and at least one pricing field).
 * Uses upsert to avoid duplicates on re-run.
 */

import mongoose from 'mongoose';
import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import path from 'path';
import dotenv from 'dotenv';
import LocationPricing from './models/LocationPricing.js';
import User from './models/User.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── helpers ──────────────────────────────────────────────────────────────────

const toNum = (val) => {
  const n = Number(val);
  return isFinite(n) && n > 0 ? n : null;
};

const extractCity = (labels) => {
  // Location labels field looks like "[Ahmedabad]" or "[Gurgaon ]"
  if (!labels || labels === '[]') return null;
  const match = String(labels).match(/\[([^\]]+)\]/);
  if (match) return match[1].trim();
  return null;
};

const parseLocation = (row) => {
  const address   = (row['Address (short text)'] || '').trim();
  const rawCity   = extractCity(row['Location (labels)']);
  const cityName  = rawCity ? rawCity.toLowerCase() : null;

  const mailingPrice = toNum(row['Mailing Plan - Pricing (currency)']);
  const brPrice      = toNum(row['BR Plan - Pricing  (currency)']);
  const gstPrice     = toNum(row['GST Plan - Pricing  (currency)']);
  const contactPersonName = (row['Contact Person Name (short text)'] || '').trim() || null;
  const phone        = String(row['Phone Number (short text)'] || '').trim() || null;

  // Must have address, city, and at least one price to be valid
  if (!address || !cityName) return null;
  if (!mailingPrice && !brPrice && !gstPrice) return null;

  // Use fallbacks: if a tier is missing, use average of the other tiers
  const defined = [mailingPrice, brPrice, gstPrice].filter(Boolean);
  const avg = Math.round(defined.reduce((a, b) => a + b, 0) / defined.length);

  return {
    cityName,
    officeAddress: address,
    pricing: {
      mailingPrice: mailingPrice || avg,
      brPrice:      brPrice      || avg,
      gstPrice:     gstPrice     || avg,
    },
    contactPersonName,
    phone,
  };
};

// ── main ─────────────────────────────────────────────────────────────────────

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('✔  Connected to MongoDB');

  // Need a seed user for createdBy — find the first admin
  const admin = await User.findOne({ role: 'admin' });
  if (!admin) {
    console.error('✖  No admin user found. Create one first.');
    process.exit(1);
  }

  const jsonPath = path.join(__dirname, '..', 'h.json');
  const raw = JSON.parse(readFileSync(jsonPath, 'utf-8'));
  console.log(`   Loaded ${raw.length} rows from h.json`);

  let inserted = 0;
  let skipped  = 0;
  let updated  = 0;

  for (const row of raw) {
    const doc = parseLocation(row);
    if (!doc) {
      skipped++;
      continue;
    }

    const filter = {
      cityName:      doc.cityName,
      officeAddress: doc.officeAddress,
    };

    const update = {
      $set: {
        ...doc,
        createdBy: admin._id,
        isActive: true,
      },
    };

    const result = await LocationPricing.findOneAndUpdate(filter, update, {
      upsert: true,
      new: true,
      runValidators: false, // relaxed for seed
    });

    if (result) {
      const wasNew = !result.__v; // crude new-check (v=0 on insert)
      wasNew ? inserted++ : updated++;
    }
  }

  console.log(`\n✔  Seed complete`);
  console.log(`   Inserted : ${inserted}`);
  console.log(`   Updated  : ${updated}`);
  console.log(`   Skipped  : ${skipped} (missing address/city/pricing)`);

  await mongoose.disconnect();
};

run().catch((err) => {
  console.error('✖  Seed failed:', err.message);
  process.exit(1);
});

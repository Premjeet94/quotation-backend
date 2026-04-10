import mongoose from 'mongoose';

const itemSchema = new mongoose.Schema({
  locationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'LocationPricing',
    required: [true, 'Location Reference is required']
  },
  cityName: {
    type: String,
    required: [true, 'City name is required']
  },
  officeAddress: {
    type: String,
    required: [true, 'Office address is required']
  },
  planPrice: {
    type: Number,
    required: [true, 'Plan price is required'],
    min: [0, 'Plan price cannot be negative']
  },
  discount: {
    type: {
      type: String,
      enum: ['percentage', 'flat'],
      default: 'flat'
    },
    value: {
      type: Number,
      min: [0, 'Discount value cannot be negative'],
      default: 0
    }
  },
  finalPrice: {
    type: Number,
    required: [true, 'Final price is required'],
    min: [0.01, 'Final price must be greater than 0']
  },
  quantity: {
    type: Number,
    default: 1,
    min: [1, 'Quantity must be at least 1']
  }
}, { _id: false }); // Prevent mongoose from creating individual IDs for each item row

const quotationSchema = new mongoose.Schema({
  quotationNo: {
    type: String,
    required: [true, 'Quotation number is required'],
    unique: true,
    trim: true,
    index: true
  },
  date: {
    type: Date,
    default: Date.now
  },
  validityDays: {
    type: Number,
    default: 7
  },
  plan: {
    type: String,
    enum: ['mailing', 'business-registration', 'gst'],
    required: [true, 'Quotation plan is required']
  },
  
  // Client Details
  clientName: {
    type: String,
    required: [true, 'Client name is required'],
    trim: true
  },
  clientCompany: {
    type: String,
    required: [true, 'Client company is required'],
    trim: true
  },
  clientEmail: {
    type: String,
    required: [true, 'Client email is required'],
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email']
  },
  clientMobile: {
    type: String,
    required: [true, 'Client mobile is required'],
    trim: true,
    match: [/^\+91\d{10}$/, 'Mobile must follow +91 followed by 10 digits format']
  },
  clientCity: {
    type: String,
    trim: true
  },

  // Consultant Details
  consultantId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  consultantName: {
    type: String,
    required: true
  },
  consultantPhone: {
    type: String,
    required: true
  },
  consultantEmail: {
    type: String,
    required: true
  },
  consultantAddress: {
    type: String
  },

  // Quotation Lines
  items: {
    type: [itemSchema],
    validate: [v => v.length > 0, 'At least one item is required in the quotation']
  },

  // Money
  subtotal: {
    type: Number,
    required: true,
    default: 0
  },
  gstAmount: {
    type: Number,
    required: true,
    default: 0
  },
  totalAmount: {
    type: Number,
    required: true,
    default: 0
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  notes: {
    type: String,
    trim: true
  }
}, { timestamps: true });

// Added a descending sort by creation date for general tracking per user
quotationSchema.index({ createdBy: 1, createdAt: -1 });

export default mongoose.model('Quotation', quotationSchema);

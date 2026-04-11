import mongoose from 'mongoose';

const locationPricingSchema = new mongoose.Schema({
  cityName: {
    type: String,
    required: [true, 'Please add a city name'],
    lowercase: true,
    trim: true
  },
  officeAddress: {
    type: String,
    required: [true, 'Please add an office address']
  },
  pricing: {
    mailingPrice: {
      type: Number,
      required: [true, 'Please add a mailing price'],
      min: [0.01, 'Mailing price must be greater than 0']
    },
    brPrice: {
      type: Number,
      required: [true, 'Please add a business registration price'],
      min: [0.01, 'BR price must be greater than 0']
    },
    gstPrice: {
      type: Number,
      required: [true, 'Please add a GST price'],
      min: [0.01, 'GST price must be greater than 0']
    }
  },
  currency: {
    type: String,
    default: 'INR',
    uppercase: true,
    trim: true
  },
  state: {
    type: String,
    trim: true
  },
  pincode: {
    type: String,
    validate: {
      validator: function(v) {
        return /^\d{6}$/.test(v);
      },
      message: props => `${props.value} is not a valid 6-digit pincode!`
    }
  },
  contactPersonName: {
    type: String,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  priority: {
    type: String,
    enum: ['P1', 'P2', 'P3', 'DISABLED'],
    default: 'P3'
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  isActive: {
    type: Boolean,
    default: true
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, { timestamps: true });

// Index for frequent queries and data integrity
locationPricingSchema.index({ cityName: 1, officeAddress: 1 }, { unique: true });
locationPricingSchema.index({ cityName: 1, isActive: 1 });

// Method to validate discount against a specific plan price
locationPricingSchema.methods.validateDiscount = function(discount, planType) {
  if (typeof discount !== 'number' || discount < 0) {
    return false;
  }

  let priceToCompare;
  switch (planType) {
    case 'mailing':
      priceToCompare = this.pricing.mailingPrice;
      break;
    case 'business-registration':
      priceToCompare = this.pricing.brPrice;
      break;
    case 'gst':
      priceToCompare = this.pricing.gstPrice;
      break;
    default:
      return false;
  }

  return discount <= priceToCompare;
};

export default mongoose.model('LocationPricing', locationPricingSchema);

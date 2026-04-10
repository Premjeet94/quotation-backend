import mongoose from 'mongoose';

const quotationCounterSchema = new mongoose.Schema({
  year: {
    type: Number,
    required: true,
    unique: true,
    index: true
  },
  seq: {
    type: Number,
    default: 0
  }
}, { timestamps: true });

export default mongoose.model('QuotationCounter', quotationCounterSchema);

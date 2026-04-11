import mongoose from 'mongoose';
import Quotation from '../models/Quotation.js';
import QuotationCounter from '../models/QuotationCounter.js';
import LocationPricing from '../models/LocationPricing.js';
import User from '../models/User.js';
import { generateQuotationPDF } from '../services/pdfService.js';

const GST_RATE = 0.18;
const QUOTATION_NUMBER_RETRY_LIMIT = 3;

const toLocationKey = (item) => {
  const raw = typeof item === 'string' ? item : item?.locationId;
  if (!raw) return '';
  if (typeof raw === 'object') {
    if (raw._id) return raw._id.toString();
    if (raw.id) return raw.id.toString();
  }
  return raw.toString();
};

const cloneItem = (item) => (item?.toObject ? item.toObject() : { ...item });

const isAdmin = (user) => user?.role === 'admin';

const isQuotationOwner = (quotation, user) => {
  const requesterId = (user?._id || user?.id)?.toString();
  return !!requesterId && quotation?.createdBy?.toString() === requesterId;
};

const calculateSummary = (quotationItems = []) => {
  const subtotal = Number(
    quotationItems
      .reduce((total, item) => total + ((item.finalPrice || 0) * (item.quantity || 1)), 0)
      .toFixed(2)
  );
  const gstAmount = Number((subtotal * GST_RATE).toFixed(2));
  const totalAmount = Number((subtotal + gstAmount).toFixed(2));

  return { subtotal, gstAmount, totalAmount };
};

const getNextQuotationNumber = async (year) => {
  const counter = await QuotationCounter.findOneAndUpdate(
    { year },
    { $inc: { seq: 1 } },
    { returnDocument: 'after', upsert: true, setDefaultsOnInsert: true }
  );
  return `FA-VO-${year}-${String(counter.seq).padStart(4, '0')}`;
};

// @desc    Create a new quotation supporting multiple cities securely
// @route   POST /quotations
// @access  Private (Sales + Admin)
export const createQuotation = async (req, res, next) => {
  try {
    const { 
      clientName, 
      clientCompany, 
      clientEmail, 
      clientMobile, 
      clientCity, 
      plan,
      items, 
      validityDays, 
      notes 
    } = req.body;

    if (!plan || !['mailing', 'business-registration', 'gst'].includes(plan)) {
      return res.status(400).json({ message: 'Valid quotation plan (mailing, business-registration, gst) is required' });
    }

    if (!['admin', 'sales'].includes(req.user?.role)) {
      return res.status(403).json({ message: 'Not authorized to create quotations' });
    }

    // 1. Basic Validation
    if (!clientName || !clientCompany || !clientEmail || !clientMobile) {
      return res.status(400).json({ message: 'Client name, company, email, and mobile are required' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'At least one item line is required' });
    }

    // 2. Loop through and process secure items
    const processedItems = [];

    for (const item of items) {
      if (!item.locationId || !item.discount) {
        return res.status(400).json({ message: 'Each item must include a valid locationId and a discount object' });
      }

      // Fetch pristine data strictly from DB
      const location = await LocationPricing.findById(item.locationId);
      
      if (!location) {
        return res.status(404).json({ message: `Location data not found for ID: ${item.locationId}` });
      }

      if (!location.isActive) {
        return res.status(400).json({ message: `Pricing for ${location.cityName} is currently disabled` });
      }

      // Map plan to specific price
      let activePrice = 0;
      if (plan === 'mailing') {
        activePrice = (location.pricing && location.pricing.mailingPrice) || 0;
      } else if (plan === 'business-registration') {
        activePrice = (location.pricing && location.pricing.brPrice) || 0;
      } else if (plan === 'gst') {
        activePrice = (location.pricing && location.pricing.gstPrice) || 0;
      } else {
        activePrice = 0;
      }
      
      if (!activePrice || activePrice <= 0) {
        return res.status(400).json({ message: `Pricing for plan '${plan}' is not configured for ${location.cityName}` });
      }

      // Compute purely numeric monetary discount for DB level validation
      let numericDiscountAmount = 0;
      if (item.discount.type === 'percentage') {
        numericDiscountAmount = (activePrice * item.discount.value) / 100;
      } else {
        numericDiscountAmount = item.discount.value || 0;
      }

      // 3. Discount Validation utilizing specific Model schema hooks
      if (!location.validateDiscount(numericDiscountAmount, plan)) {
         return res.status(400).json({ message: `Discount logic invalid or excessive for ${location.cityName}` });
      }

      // Assemble totally enforced item tracking list
      processedItems.push({
        locationId: location._id,
        cityName: location.cityName,
        officeAddress: location.officeAddress,
        planPrice: activePrice,
        discount: {
          type: item.discount.type || 'flat',
          value: item.discount.value || 0
        },
        finalPrice: activePrice - numericDiscountAmount,
        quantity: item.quantity || 1
      });
    }

    // 4. Validate & Gather Originator Consultant details directly
    const consultantId = req.user._id || req.user.id;
    const consultant = await User.findById(consultantId);

    if (!consultant) {
      return res.status(404).json({ message: 'Consultant not found or valid session expired' });
    }

    // 5. Generate deterministic, collision-safe Quotation Code logic FA-VO-YYYY-XXXX
    const currentYear = new Date().getFullYear();
    const summary = calculateSummary(processedItems);
    const payload = {
      date: new Date(),
      validityDays: validityDays || 7,
      clientName,
      clientCompany,
      clientEmail,
      clientMobile,
      clientCity,
      plan,
      consultantId: consultant._id,
      consultantName: consultant.name,
      consultantPhone: consultant.phone || 'N/A',
      consultantEmail: consultant.email,
      consultantAddress: consultant.officeAddress || 'N/A',
      items: processedItems,
      notes,
      createdBy: consultant._id,
      ...summary
    };

    let quotation;

    for (let attempt = 0; attempt < QUOTATION_NUMBER_RETRY_LIMIT; attempt += 1) {
      const quotationNo = await getNextQuotationNumber(currentYear);

      try {
        quotation = await Quotation.create({
          quotationNo,
          ...payload
        });
        break;
      } catch (error) {
        const isQuotationNoConflict =
          error?.code === 11000 &&
          (error?.keyPattern?.quotationNo || error?.keyValue?.quotationNo);

        if (isQuotationNoConflict) {
          if (attempt === QUOTATION_NUMBER_RETRY_LIMIT - 1) {
            return res.status(409).json({ message: 'Quotation number conflict, please retry' });
          }
          continue;
        }
        throw error;
      }
    }

    res.status(201).json(quotation);

  } catch (error) {
    next(error);
  }
};

// @desc    Get quotations list with pagination
// @route   GET /api/quotations
// @access  Private (Sales + Admin)
export const getQuotations = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 20;
    const skip = (page - 1) * limit;

    const filter = isAdmin(req.user)
      ? {}
      : { createdBy: req.user._id || req.user.id };

    const [quotations, total] = await Promise.all([
      Quotation.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .select('quotationNo clientName clientCompany status createdAt totalAmount validityDays date plan'),
      Quotation.countDocuments(filter)
    ]);

    return res.json({ quotations, page, pages: Math.ceil(total / limit), total });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single quotation by id
// @route   GET /api/quotations/:id
// @access  Private (Sales + Admin)
export const getQuotationById = async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id);
    if (!quotation) {
      return res.status(404).json({ message: 'Quotation not found' });
    }
    if (!isAdmin(req.user) && !isQuotationOwner(quotation, req.user)) {
      return res.status(403).json({ message: 'Not authorized to view this quotation' });
    }
    return res.json(quotation);
  } catch (error) {
    next(error);
  }
};

// @desc    Get a quotation for public preview
// @route   GET /api/quotations/public/:id
// @access  Public
export const getPublicQuotation = async (req, res, next) => {
  try {
    const quotation = await Quotation.findById(req.params.id)
      .select('-createdBy -consultantId -__v');
    if (!quotation) {
      return res.status(404).json({ message: 'Quotation not found' });
    }
    return res.json(quotation);
  } catch (error) {
    next(error);
  }
};

// @desc    Download quotation as PDF
// @route   GET /api/quotations/:id/pdf
// @access  Public
export const downloadPDF = async (req, res, next) => {
  const quotationId = req.params.id;

  // Validate ObjectID format before querying
  if (!mongoose.Types.ObjectId.isValid(quotationId)) {
    return res.status(400).json({
      error: 'INVALID_ID_FORMAT',
      message: 'The provided quotation ID is not a valid MongoDB ObjectId',
      quotationId
    });
  }

  try {
    // Check if quotation exists first to fail fast with 404
    const quotation = await Quotation.findById(quotationId).select('quotationNo');
    if (!quotation) {
      return res.status(404).json({
        error: 'INVALID_ID',
        message: 'Quotation not found',
        quotationId
      });
    }

    const { buffer, fontWarning } = await generateQuotationPDF(quotationId);

    // Success response with headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="Quotation_${quotation.quotationNo}.pdf"`);
    if (fontWarning) {
      res.setHeader('X-Font-Warning', 'true');
    }

    return res.send(buffer);

  } catch (error) {
    if (error.message === 'QUEUE_FULL') {
      return res.status(503).json({
        error: 'QUEUE_FULL',
        message: 'Server is currently at capacity. Please try again later.',
        quotationId,
        retryAfter: '30'
      });
    }

    if (error.message === 'SHUTTING_DOWN') {
      return res.status(503).json({
        error: 'SHUTTING_DOWN',
        message: 'Server is undergoing maintenance. Please retry in 30 seconds.',
        quotationId,
        retryAfter: '30'
      });
    }

    if (error.name === 'TimeoutError' || error.message.includes('timeout')) {
      return res.status(500).json({
        error: 'RENDER_TIMEOUT',
        message: 'PDF generation exceeded time limit. Please retry.',
        quotationId
      });
    }

    // Generic error
    console.error(`[PDF_FAIL] ${quotationId}:`, error);
    return res.status(500).json({
      error: 'BROWSER_CRASH',
      message: 'A critical error occurred while generating the PDF.',
      quotationId
    });
  }
};



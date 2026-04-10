import LocationPricing from '../models/LocationPricing.js';
import Quotation from '../models/Quotation.js';

// @desc    Create a new location pricing
// @route   POST /locations
// @access  Private/Admin
export const createLocation = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized as an admin' });
    }

    const { cityName, officeAddress, pricing, currency, state, pincode, isActive, contactPersonName, phone } = req.body;

    if (!cityName || !officeAddress || !pricing || !pricing.mailingPrice || !pricing.brPrice || !pricing.gstPrice) {
      return res.status(400).json({ message: 'cityName, officeAddress, and all pricing tiers (mailingPrice, brPrice, gstPrice) are required' });
    }

    if (pricing.mailingPrice <= 0 || pricing.brPrice <= 0 || pricing.gstPrice <= 0) {
      return res.status(400).json({ message: 'All prices must be greater than 0' });
    }

    const locationExists = await LocationPricing.findOne({ 
      cityName: cityName.toLowerCase().trim(),
      officeAddress: officeAddress.trim()
    });
    if (locationExists) {
      return res.status(400).json({ message: 'Location with this city and address already exists' });
    }

    const location = await LocationPricing.create({
      cityName,
      officeAddress,
      pricing,
      currency,
      state,
      pincode,
      isActive,
      contactPersonName,
      phone,
      createdBy: req.user._id || req.user.id
    });

    res.status(201).json(location);
  } catch (error) {
    next(error);
  }
};

// @desc    Get all locations with pagination
// @route   GET /locations
// @access  Private
export const getLocations = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 100;
    const skip = (page - 1) * limit;

    const locations = await LocationPricing.find({})
      .skip(skip)
      .limit(limit)
      .sort({ cityName: 1 })
      .populate('createdBy', 'name email');

    const total = await LocationPricing.countDocuments();

    res.json({
      locations,
      page,
      pages: Math.ceil(total / limit),
      total
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get a single location by city name
// @route   GET /locations/:city
// @access  Private
export const getLocationByCity = async (req, res, next) => {
  try {
    const { city } = req.params;
    
    // Will find only active locations by default, adjust if you want both
    const locations = await LocationPricing.find({ 
      cityName: city.toLowerCase().trim(),
      isActive: true 
    });

    if (locations.length === 0) {
      return res.status(404).json({ message: 'Active location not found for this city' });
    }

    res.json(locations);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a location
// @route   PUT /locations/:id
// @access  Private/Admin
export const updateLocation = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized as an admin' });
    }

    const location = await LocationPricing.findById(req.params.id);

    if (!location) {
      return res.status(404).json({ message: 'Location not found' });
    }

    const { officeAddress, pricing, currency, state, pincode, isActive, cityName, contactPersonName, phone } = req.body;

    // Explicitly prevent updating the cityName
    if (cityName && cityName.toLowerCase().trim() !== location.cityName) {
      return res.status(400).json({ message: 'City name cannot be updated' });
    }

    if (pricing) {
      if (pricing.mailingPrice !== undefined && pricing.mailingPrice <= 0) {
        return res.status(400).json({ message: 'Mailing price must be greater than 0' });
      }
      if (pricing.brPrice !== undefined && pricing.brPrice <= 0) {
        return res.status(400).json({ message: 'BR price must be greater than 0' });
      }
      if (pricing.gstPrice !== undefined && pricing.gstPrice <= 0) {
        return res.status(400).json({ message: 'GST price must be greater than 0' });
      }
      location.pricing = { ...location.pricing, ...pricing };
    }

    location.officeAddress = officeAddress !== undefined ? officeAddress : location.officeAddress;
    location.currency = currency !== undefined ? currency : location.currency;
    location.state = state !== undefined ? state : location.state;
    location.pincode = pincode !== undefined ? pincode : location.pincode;
    location.isActive = isActive !== undefined ? isActive : location.isActive;
    location.contactPersonName = contactPersonName !== undefined ? contactPersonName : location.contactPersonName;
    location.phone = phone !== undefined ? phone : location.phone;

    const updatedLocation = await location.save();
    
    res.json(updatedLocation);
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a location
// @route   DELETE /locations/:id
// @access  Private/Admin
export const deleteLocation = async (req, res, next) => {
  try {
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized as an admin' });
    }

    const location = await LocationPricing.findById(req.params.id);

    if (!location) {
      return res.status(404).json({ message: 'Location not found' });
    }

    const inUse = await Quotation.exists({
      'items.locationId': location._id,
      status: { $in: ['draft', 'sent'] }
    });
    if (inUse) {
      return res.status(409).json({
        message: 'Location is referenced by active quotations and cannot be deleted'
      });
    }

    await LocationPricing.deleteOne({ _id: location._id });
    
    res.json({ message: 'Location removed successfully' });
  } catch (error) {
    next(error);
  }
};

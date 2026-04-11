import LocationPricing from '../models/LocationPricing.js';
import Quotation from '../models/Quotation.js';
import AuditLog from '../models/AuditLog.js';
import { locationCache } from '../services/cacheService.js';

const ADMIN_ROLES = ['admin', 'superadmin'];
const PRIORITY_WEIGHTS = { 'P1': 1, 'P2': 2, 'P3': 3, 'DISABLED': 99 };

// @desc    Create a new location pricing
// @route   POST /locations
// @access  Private/Admin
export const createLocation = async (req, res, next) => {
  try {
    const { cityName, officeAddress, pricing, currency, state, pincode, isActive, contactPersonName, phone, priority } = req.body;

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
      priority: priority || 'P3',
      createdBy: req.user._id || req.user.id
    });

    // Invalidate cache
    locationCache.invalidate();

    // Check P1 threshold for meta
    const p1Count = await LocationPricing.countDocuments({ priority: 'P1' });
    
    res.status(201).json({
      data: location,
      meta: {
        p1Count,
        warning: p1Count > 5 ? 'Threshold exceeded: Too many P1 locations (max 5 recommended)' : null
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all locations with pagination
// @route   GET /locations
// @access  Private
export const getLocations = async (req, res, next) => {
  try {
    const isAdmin = ADMIN_ROLES.includes(req.user?.role);
    const cacheKey = `locations_${isAdmin ? 'admin' : 'sales'}`;
    
    // Attempt cache hit
    const cachedData = locationCache.get(cacheKey);
    if (cachedData) {
      return res.json(cachedData);
    }

    // Build Query
    const query = {};
    if (!isAdmin) {
      query.priority = { $ne: 'DISABLED' };
      query.isActive = true;
    }

    let locations = await LocationPricing.find(query)
      .populate('createdBy', 'name email');

    // Deterministic Sorting: Priority Weight -> City Name
    locations.sort((a, b) => {
      const weightA = PRIORITY_WEIGHTS[a.priority] || 3;
      const weightB = PRIORITY_WEIGHTS[b.priority] || 3;
      if (weightA !== weightB) return weightA - weightB;
      return a.cityName.localeCompare(b.cityName);
    });

    const p1Count = locations.filter(l => l.priority === 'P1').length;
    const total = await LocationPricing.countDocuments(query);

    const response = {
      locations: locations, // Kept key for compatibility
      total,
      meta: {
        p1Count,
        warning: (!isAdmin && locations.length === 0) ? 'No active locations available for sale.' : null,
        p1ThresholdWarning: (isAdmin && p1Count > 5) ? 'Too many P1 locations configured' : null
      }
    };

    // Store in cache
    locationCache.set(cacheKey, response);

    res.json(response);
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
    if (!ADMIN_ROLES.includes(req.user?.role)) {
      return res.status(403).json({ message: 'Not authorized as an admin' });
    }

    const location = await LocationPricing.findById(req.params.id);

    if (!location) {
      return res.status(404).json({ message: 'Location not found' });
    }

    const { officeAddress, pricing, currency, state, pincode, isActive, cityName, contactPersonName, phone, priority } = req.body;

    // Explicitly prevent updating the cityName
    if (cityName && cityName.toLowerCase().trim() !== location.cityName) {
      return res.status(400).json({ message: 'City name cannot be updated' });
    }

    // Audit Logging if Priority changes
    if (priority && priority !== location.priority) {
      await AuditLog.create({
        action: 'PRIORITY_CHANGE',
        resourceId: location._id,
        previousValue: location.priority,
        newValue: priority,
        performedBy: req.user._id || req.user.id
      });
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
    location.priority = priority !== undefined ? priority : location.priority;
    location.updatedBy = req.user._id || req.user.id;

    const updatedLocation = await location.save();
    
    // Invalidate cache
    locationCache.invalidate();

    const p1Count = await LocationPricing.countDocuments({ priority: 'P1' });

    res.json({
      data: updatedLocation,
      meta: {
        p1Count,
        warning: p1Count > 5 ? 'Threshold exceeded: Too many P1 locations' : null
      }
    });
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
    
    // Invalidate cache
    locationCache.invalidate();

    res.json({ message: 'Location removed successfully' });
  } catch (error) {
    next(error);
  }
};

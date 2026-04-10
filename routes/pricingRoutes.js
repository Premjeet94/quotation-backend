import express from 'express';
import {
  createLocation,
  getLocations,
  getLocationByCity,
  updateLocation,
  deleteLocation
} from '../controllers/locationPricingController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Route: /api/pricing
router.route('/')
  .post(protect, authorizeRoles('admin'), createLocation)
  .get(protect, authorizeRoles('admin', 'sales'), getLocations);

// Route: /api/pricing/:city
// Place this before /:id in case a city string could conflict with an id format
router.get('/:city', protect, authorizeRoles('admin', 'sales'), getLocationByCity);

// Route: /api/pricing/:id
router.route('/:id')
  .put(protect, authorizeRoles('admin'), updateLocation)
  .delete(protect, authorizeRoles('admin'), deleteLocation);

export default router;

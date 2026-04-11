import express from 'express';
import {
  createQuotation,
  getQuotations,
  getQuotationById,
  getPublicQuotation,
  downloadPDF
} from '../controllers/quotationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// @route   GET /api/quotations/public/:id
// @access  Public
router.get('/public/:id', getPublicQuotation);

// @route   GET /api/quotations
// @access  Private
router.get('/', protect, authorizeRoles('admin', 'sales'), getQuotations);

// @route   POST /api/quotations
// @access  Private
router.post('/', protect, authorizeRoles('admin', 'sales'), createQuotation);

// @route   GET /api/quotations/:id/pdf
// @access  Public
router.get('/:id/pdf', downloadPDF);

// @route   GET /api/quotations/:id
// @access  Private
router.get('/:id', protect, authorizeRoles('admin', 'sales'), getQuotationById);

export default router;


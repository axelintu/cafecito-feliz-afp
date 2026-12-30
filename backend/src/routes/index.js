import express from 'express';
import authRoutes from './authRoutes.js';
import productRoutes from './productRoutes.js';
import customerRoutes from './customerRoutes.js';
import saleRoutes from './saleRoutes.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = express.Router();

router.use('/auth', authRoutes);
router.use('/products', productRoutes);
router.use('/customers', authMiddleware, customerRoutes);
router.use('/sales', authMiddleware, saleRoutes);

export default router;

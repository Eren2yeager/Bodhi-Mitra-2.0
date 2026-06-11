// src/routes/admin.routes.ts
import { Router } from 'express';
import {
  getAllUsers,
  verifyPsychologist,
  suspendUser,
  deleteUser,
  getAllConsultations,
  getAdminStats
} from '../controllers/admin.controller';
import { authenticate } from '../middlewares/auth.middleware';
import { allowRoles } from '../middlewares/role.middleware';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticate, allowRoles('admin'));

// User management
router.get('/users', getAllUsers);
router.patch('/users/:id/verify', verifyPsychologist);
router.patch('/users/:id/suspend', suspendUser);
router.delete('/users/:id', deleteUser);

// Consultation management
router.get('/consultations', getAllConsultations);

// Stats
router.get('/stats', getAdminStats);

export default router;

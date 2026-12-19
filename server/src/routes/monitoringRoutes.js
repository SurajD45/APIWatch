import { Router } from 'express';
import { getMonitoringSummary } from '../controllers/monitoringController.js';

const router = Router();

router.get('/summary', getMonitoringSummary);

export default router;

import { Router } from 'express';
import {
  getAnalyticsOverview,
  getStatusDistribution,
  getEndpointPerformance,
  getRequestVolume,
  getRecentTraffic,
} from '../controllers/analyticsController.js';

const router = Router();

router.get('/overview', getAnalyticsOverview);
router.get('/status-distribution', getStatusDistribution);
router.get('/endpoint-performance', getEndpointPerformance);
router.get('/volume', getRequestVolume);
router.get('/recent-traffic', getRecentTraffic);

export default router;

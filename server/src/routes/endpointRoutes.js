import { Router } from 'express';
import {
  createEndpoint,
  getEndpoints,
  getEndpointById,
  deleteEndpoint,
} from '../controllers/endpointController.js';
import {
  triggerEndpointCheck,
  getEndpointHealth,
  getEndpointHistory,
} from '../controllers/monitoringController.js';
import { validateEndpoint } from '../middleware/validateEndpoint.js';

const router = Router();

router.post('/', validateEndpoint, createEndpoint);
router.get('/', getEndpoints);
router.get('/:id', getEndpointById);
router.delete('/:id', deleteEndpoint);

router.post('/:id/check', triggerEndpointCheck);
router.get('/:id/health', getEndpointHealth);
router.get('/:id/history', getEndpointHistory);

export default router;

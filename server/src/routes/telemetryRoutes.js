import { Router } from 'express';
import { ingestTelemetry } from '../controllers/telemetryController.js';
import { validateTelemetry } from '../middleware/validateTelemetry.js';

const router = Router();

router.post('/ingest', validateTelemetry, ingestTelemetry);

export default router;

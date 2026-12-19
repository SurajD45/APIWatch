import { Router } from 'express';

const router = Router();

router.get('/', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    service: 'apiwatch-demo-api',
    timestamp: new Date().toISOString(),
  });
});

export default router;

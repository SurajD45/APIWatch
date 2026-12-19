import { Router } from 'express';

const router = Router();

router.get('/ok', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'Demo endpoint is healthy',
    timestamp: new Date().toISOString(),
  });
});

router.post('/echo', (req, res) => {
  res.status(201).json({
    status: 'ok',
    message: 'POST request processed',
    receivedKeys: req.body && typeof req.body === 'object' ? Object.keys(req.body) : [],
    timestamp: new Date().toISOString(),
  });
});

router.get('/slow', (req, res) => {
  const parsed = Number.parseInt(req.query.delay, 10);
  const delayMs = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 30000) : 2500;

  setTimeout(() => {
    res.status(200).json({
      status: 'ok',
      delayedMs: delayMs,
      timestamp: new Date().toISOString(),
    });
  }, delayMs);
});

router.get('/error', (_req, res) => {
  res.status(500).json({
    status: 'error',
    message: 'Simulated 500 Internal Server Error',
    timestamp: new Date().toISOString(),
  });
});

router.get('/timeout', (req, res) => {
  const parsed = Number.parseInt(req.query.delay, 10);
  const delayMs = Number.isFinite(parsed) && parsed > 0 ? Math.min(parsed, 30000) : 15000;

  setTimeout(() => {
    if (!res.headersSent) {
      res.status(200).json({
        status: 'ok',
        delayedMs: delayMs,
      });
    }
  }, delayMs);
});

export default router;

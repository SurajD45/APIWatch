import TrafficEvent from '../models/TrafficEvent.js';

const RANGE_MS = {
  '1h': 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
};

function parseTimeRange(rangeParam) {
  const range = typeof rangeParam === 'string' && rangeParam.trim() ? rangeParam.trim() : '24h';
  if (!Object.hasOwn(RANGE_MS, range)) {
    const error = new Error('Invalid range parameter. Supported values: 1h, 24h, 7d');
    error.statusCode = 400;
    throw error;
  }

  return {
    range,
    since: new Date(Date.now() - RANGE_MS[range]),
  };
}

export async function getAnalyticsOverview(req, res, next) {
  try {
    const { range, since } = parseTimeRange(req.query.range);

    const [result] = await TrafficEvent.aggregate([
      { $match: { timestamp: { $gte: since } } },
      {
        $group: {
          _id: null,
          totalRequests: { $sum: 1 },
          successfulRequests: {
            $sum: { $cond: [{ $lt: ['$statusCode', 400] }, 1, 0] },
          },
          failedRequests: {
            $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] },
          },
          averageResponseTime: { $avg: '$responseTime' },
        },
      },
    ]);

    const totalRequests = result?.totalRequests ?? 0;
    const successfulRequests = result?.successfulRequests ?? 0;
    const failedRequests = result?.failedRequests ?? 0;
    const averageResponseTime = result ? Math.round(result.averageResponseTime) : 0;

    const successRate =
      totalRequests > 0 ? Number(((successfulRequests / totalRequests) * 100).toFixed(2)) : 0;
    const failureRate =
      totalRequests > 0 ? Number(((failedRequests / totalRequests) * 100).toFixed(2)) : 0;

    res.status(200).json({
      status: 'success',
      range,
      data: {
        totalRequests,
        successfulRequests,
        failedRequests,
        averageResponseTime,
        successRate,
        failureRate,
      },
    });
  } catch (error) {
    next(error);
  }
}

export async function getStatusDistribution(req, res, next) {
  try {
    const { range, since } = parseTimeRange(req.query.range);

    const distribution = await TrafficEvent.aggregate([
      { $match: { timestamp: { $gte: since } } },
      {
        $group: {
          _id: '$statusCode',
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          statusCode: '$_id',
          count: 1,
        },
      },
    ]);

    res.status(200).json({
      status: 'success',
      range,
      data: distribution,
    });
  } catch (error) {
    next(error);
  }
}

export async function getEndpointPerformance(req, res, next) {
  try {
    const { range, since } = parseTimeRange(req.query.range);

    const endpoints = await TrafficEvent.aggregate([
      { $match: { timestamp: { $gte: since } } },
      {
        $group: {
          _id: '$path',
          totalRequests: { $sum: 1 },
          successfulRequests: {
            $sum: { $cond: [{ $lt: ['$statusCode', 400] }, 1, 0] },
          },
          failedRequests: {
            $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] },
          },
          averageResponseTime: { $avg: '$responseTime' },
          maximumResponseTime: { $max: '$responseTime' },
        },
      },
      { $sort: { totalRequests: -1 } },
      {
        $project: {
          _id: 0,
          path: '$_id',
          totalRequests: 1,
          successfulRequests: 1,
          failedRequests: 1,
          averageResponseTime: { $round: ['$averageResponseTime', 0] },
          maximumResponseTime: 1,
        },
      },
    ]);

    res.status(200).json({
      status: 'success',
      range,
      data: endpoints,
    });
  } catch (error) {
    next(error);
  }
}

export async function getRequestVolume(req, res, next) {
  try {
    const { range, since } = parseTimeRange(req.query.range);
    const truncConfig =
      range === '1h'
        ? { unit: 'minute', binSize: 5 }
        : range === '24h'
          ? { unit: 'hour', binSize: 1 }
          : { unit: 'day', binSize: 1 };

    const volume = await TrafficEvent.aggregate([
      { $match: { timestamp: { $gte: since } } },
      {
        $group: {
          _id: {
            $dateTrunc: {
              date: '$timestamp',
              unit: truncConfig.unit,
              binSize: truncConfig.binSize,
            },
          },
          requests: { $sum: 1 },
          errors: {
            $sum: { $cond: [{ $gte: ['$statusCode', 400] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          bucket: '$_id',
          requests: 1,
          errors: 1,
        },
      },
    ]);

    res.status(200).json({
      status: 'success',
      range,
      data: volume,
    });
  } catch (error) {
    next(error);
  }
}

export async function getRecentTraffic(req, res, next) {
  try {
    const { range, since } = parseTimeRange(req.query.range);
    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, 100) : 25;

    const events = await TrafficEvent.find({ timestamp: { $gte: since } })
      .sort({ timestamp: -1 })
      .limit(limit)
      .lean();

    res.status(200).json({
      status: 'success',
      range,
      count: events.length,
      data: events,
    });
  } catch (error) {
    next(error);
  }
}

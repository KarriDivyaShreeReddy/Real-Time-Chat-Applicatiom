const Redis = require('ioredis');
let redisClient;

const connectRedis = () => {
  redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6379');
  redisClient.on('connect', () => console.log('✅ Redis Connected'));
  redisClient.on('error', (err) => console.error('❌ Redis Error:', err));
  return redisClient;
};

const getRedis = () => redisClient;

module.exports = connectRedis;
module.exports.getRedis = getRedis;

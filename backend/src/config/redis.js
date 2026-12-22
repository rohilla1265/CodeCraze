import { createClient } from 'redis';

const redisClient = createClient({
    username: 'default',
    password: process.env.REDIS_KEY,
    socket: {
        host: 'redis-10632.crce292.ap-south-1-2.ec2.cloud.redislabs.com',
        port: 10632
    }
});
export default redisClient;

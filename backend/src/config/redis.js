import { createClient } from 'redis';

const redisClient = createClient({
    username: 'default',
    password: 'P5VtQtqgEw4ma1TB84GHnXYz4WCUXeTz',
    socket: {
        host: 'redis-10632.crce292.ap-south-1-2.ec2.cloud.redislabs.com',
        port: 10632
    }
});
export default redisClient;

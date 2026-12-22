import { createClient } from 'redis';

const redisClient = createClient({
    username: 'default',
    password: 'P5VtQtqgEw4ma1TB84GHnXYz4WCUXeTz',
    socket: {
        host: 'redis-12378.c326.us-east-1-3.ec2.cloud.redislabs.com',
        port: 12378
    }
});
export default redisClient;

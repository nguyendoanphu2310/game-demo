// api gateway

import Fastify from 'fastify';
import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import swagger from '@fastify/swagger';
import swaggerUi from '@fastify/swagger-ui';
import routes from './routes/index.ts';
import type { ErrorRes } from './cores/constants.ts';
// import auth from './routes/auth';
// import profile from './routes/profile';

const bootstrap = async () => {


    const fastify = Fastify({
        logger: true
    });
    await fastify.register(cors, {
        // put your options here
        origin: true /* (origin, cb) => {
            const hostname = new URL(origin as string).hostname
            if (hostname === "localhost") {
                //  Request from localhost will pass
                cb(null, true)
                return
            }
            // Generate an error on other origins, disabling access
            cb(new Error("Not allowed"), false)
        } */,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'HEAD']
    });
    fastify.register(helmet);


    await fastify.register(swagger, /* {
        openapi: {
            openapi: '3.0.0',
            info: {
                title: 'Test swagger',
                description: 'Testing the Fastify swagger API',
                version: '0.1.0'
            },
            servers: [
                {
                    url: 'http://localhost:3000',
                    description: 'Development server'
                }
            ],
            tags: [
                { name: 'user', description: 'User related end-points' },
                { name: 'code', description: 'Code related end-points' }
            ],
            components: {
                securitySchemes: {
                    apiKey: {
                        type: 'apiKey',
                        name: 'apiKey',
                        in: 'header'
                    }
                }
            },
            externalDocs: {
                url: 'https://swagger.io',
                description: 'Find more info here'
            }
        }
    } */)

    await fastify.register(swaggerUi, {
        routePrefix: '/docs',
    });
    // await fastify.ready();
    // fastify.swagger();
    fastify.register(routes);

    fastify.addSchema({
        $id: 'res-error',
        type: 'object',
        properties: {
            statusCode: { type: 'number' },
            payload: { type: 'object' },
            msg: { type: 'string' }
        }
    })
    fastify.setErrorHandler((error: ErrorRes, request, reply) => {
        request.log.error({
            err: error,
            reqId: request.id,
            ip: request.ip,
            uid: (request as any).user?.uid,
            deviceId: request.headers['x-device-id'],
            body: request.body,

        }, 'Unhandled request error');


        const statusCode = error.statusCode || 500;
        reply.status(statusCode).send({
            statusCode,
            msg: statusCode == 500 ? 'Internal Server Error' : error.msg,
            reqId: request.id
        })
    });
    fastify.listen({ port: 3000 }, function (err, address) {
        if (err) {
            fastify.log.error(err)
            process.exit(1)
        }
        // Server is now listening on ${address}
    })
}

bootstrap()
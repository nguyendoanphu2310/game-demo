import type { FastifyInstance } from 'fastify';
import { SCHEMA, type ErrorRes } from '../cores/constants.ts';
import Ajv from "ajv"
/**
 * Encapsulates the routes
 * @param {FastifyInstance} fastify  Encapsulated Fastify Instance
 * @param {Object} options plugin options, refer to https://fastify.dev/docs/latest/Reference/Plugins/#plugin-options
 */
async function routes(fastify: FastifyInstance, options: Object) {

  fastify.addSchema({
    $id: 'AuthSchema', type: 'object',
    required: ['un', 'pass'],
    properties: {
      un: { type: 'string' },
      pass: { type: 'string' },
    },
  })
  fastify.addSchema({
    $id: 'AuthResSchema', type: 'object',
    properties: {
      un: { type: 'string' },
      nn: { type: 'string' },
      avatar: { type: 'number' },
      token: { type: 'string' },
    },
  })

  fastify.post('/auth/sign_in', {
    schema: {
      body: fastify.getSchema('AuthSchema'),
      response: {
        200: fastify.getSchema('AuthResSchema'),
        400: fastify.getSchema(SCHEMA.ErrorSchema)
      }
    }
  }, async (request, reply) => {
    //kiểm tra body

    //kiểm tra db

    //tạo JWT


    //trả về
    let user = {un:'a', nn: 'n_a'}
    request.log.info(`AuthResSchema: ${JSON.stringify(fastify.getSchema('AuthResSchema'))}`)
    reply.send(user);
  })



  fastify.post('/auth/sign_up', {
    schema: {
      body: fastify.getSchema('AuthSchema'),
      response: {
        200: fastify.getSchema('AuthResSchema'),
        400: fastify.getSchema(SCHEMA.ErrorSchema)
      }
    }
  }, async (request, reply) => {
    //kiểm tra body

    //kiểm tra db

    //tạo user

    //tạo JWT


    //trả về
    // return { hello: 'auth' }
  })

}
//ESM
export default routes;

import type {FastifyInstance} from 'fastify'
import auth from './auth.ts'
import profile from './profile.ts'


/**
 * Encapsulates the routes
 * @param {FastifyInstance} fastify  Encapsulated Fastify Instance
 * @param {Object} options plugin options, refer to https://fastify.dev/docs/latest/Reference/Plugins/#plugin-options
 */
async function routes(fastify: FastifyInstance, options: Object) {
    fastify.register(auth)
    fastify.register(profile)
}

//ESM
export default routes;

import auth from './auth'
import profile from './profile'
/**
 * Encapsulates the routes
 * @param {FastifyInstance} fastify  Encapsulated Fastify Instance
 * @param {Object} options plugin options, refer to https://fastify.dev/docs/latest/Reference/Plugins/#plugin-options
 */
async function routes(fastify: any, options: any) {
    fastify.route(auth(fastify, options))
    fastify.route(profile(fastify, options))
}

//ESM
export default routes;
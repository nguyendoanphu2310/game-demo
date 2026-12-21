/**
 * Encapsulates the routes
 * @param {FastifyInstance} fastify  Encapsulated Fastify Instance
 * @param {Object} options plugin options, refer to https://fastify.dev/docs/latest/Reference/Plugins/#plugin-options
 */
async function routes (fastify:any, options:any) {
  fastify.post('/auth', async (request: any, reply: any) => {
    return { hello: 'auth' }
  })
}

//ESM
export default routes;
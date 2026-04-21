import { randomUUID } from 'node:crypto'
import { type FastifyPluginAsync } from 'fastify'

interface RequestVerificationQuery {
  type: string
}

const requestVerificationRoute: FastifyPluginAsync = async (fastify) => {
  fastify.get<{ Querystring: RequestVerificationQuery }>('/request-verification', {
    schema: {
      querystring: {
        type: 'object',
        required: ['type'],
        properties: {
          type: { type: 'string', minLength: 1 },
        },
      },
    },
    handler: async (request) => {
      return {
        token: randomUUID(),
        type: request.query.type,
      }
    },
  })
}

export default requestVerificationRoute

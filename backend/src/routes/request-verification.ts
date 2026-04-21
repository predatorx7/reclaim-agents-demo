import { type FastifyPluginAsync } from 'fastify'
import { ReclaimProofRequest } from '@reclaimprotocol/js-sdk'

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
    handler: async (request, reply) => {
      if (request.query.type !== 'razorpay') {
        return reply.badRequest(`Unsupported verification type: ${request.query.type}`)
      }

      const { RECLAIM_APP_ID, RECLAIM_APP_SECRET, RECLAIM_PROVIDER_ID } = fastify.config

      const proofRequest = await ReclaimProofRequest.init(
        RECLAIM_APP_ID,
        RECLAIM_APP_SECRET,
        RECLAIM_PROVIDER_ID,
        {
          envUrl: 'http://localhost:3004'
        }
      )

      return {
        token: proofRequest.getSessionId(),
        type: request.query.type,
        reclaimRequestJson: proofRequest.toJsonString(),
      }
    },
  })
}

export default requestVerificationRoute

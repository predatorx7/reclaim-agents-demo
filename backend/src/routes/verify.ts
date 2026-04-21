import { type FastifyPluginAsync } from 'fastify'
import { verifyProof, type Proof } from '@reclaimprotocol/js-sdk'

interface VerifyBody {
  token: string
  type: string
  data: { proofs: Proof | Proof[] }
}

const verifyRoute: FastifyPluginAsync = async (fastify) => {
  fastify.post<{ Body: VerifyBody }>('/verify', {
    schema: {
      body: {
        type: 'object',
        required: ['token', 'type', 'data'],
        properties: {
          token: { type: 'string', minLength: 1 },
          type: { type: 'string', minLength: 1 },
          data: {
            type: 'object',
            required: ['proofs'],
            properties: {
              proofs: {},
            },
          },
        },
      },
    },
    handler: async (request, reply) => {
      if (request.body.type !== 'razorpay') {
        return reply.badRequest(`Unsupported verification type: ${request.body.type}`)
      }

      const { RECLAIM_PROVIDER_ID } = fastify.config
      const result = await verifyProof(request.body.data.proofs, {
        providerId: RECLAIM_PROVIDER_ID,
      })

      if (!result.isVerified) {
        request.log.warn(
          { error: result.error?.message },
          'Reclaim proof failed verification',
        )
        return { eligible: false, details: null }
      }

      const details = result.data.map((d) => d.extractedParameters)
      return { eligible: true, details }
    },
  })
}

export default verifyRoute

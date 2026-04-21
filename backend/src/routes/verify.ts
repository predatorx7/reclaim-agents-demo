import { type FastifyPluginAsync } from 'fastify'

interface VerifyBody {
  token: string
  type: string
  data: Record<string, unknown>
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
          data: { type: 'object' },
        },
      },
    },
    handler: async () => {
      return { eligible: Math.random() < 0.5 }
    },
  })
}

export default verifyRoute

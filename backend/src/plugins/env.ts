import fp from 'fastify-plugin'
import fastifyEnv from '@fastify/env'

export interface ReclaimConfig {
  RECLAIM_APP_ID: string
  RECLAIM_APP_SECRET: string
  RECLAIM_PROVIDER_ID: string
}

declare module 'fastify' {
  export interface FastifyInstance {
    config: ReclaimConfig
  }
}

const schema = {
  type: 'object',
  required: ['RECLAIM_APP_ID', 'RECLAIM_APP_SECRET', 'RECLAIM_PROVIDER_ID'],
  properties: {
    RECLAIM_APP_ID: { type: 'string', minLength: 1 },
    RECLAIM_APP_SECRET: { type: 'string', minLength: 1 },
    RECLAIM_PROVIDER_ID: { type: 'string', minLength: 1 },
  },
}

export default fp(async (fastify) => {
  await fastify.register(fastifyEnv, {
    confKey: 'config',
    schema,
    dotenv: true,
  })
})

import { PrismaClient } from '../generated/prisma/client.js'

declare module 'fastify' {
  interface FastifyInstance {
    prisma: PrismaClient
  }

  interface FastifyRequest {
    user: {
      userId: string
      tokenVersion: number
    }
  }
}

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: {
      userId: string
      tokenVersion: number
    }
    user: {
      userId: string
      tokenVersion: number
    }
  }
}
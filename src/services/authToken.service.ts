import { FastifyInstance } from 'fastify'
import { PrismaClient } from '../generated/prisma/client.js'

export interface JwtPayload {
  userId: string
  tokenVersion: number
}

export function signAuthToken(fastify: FastifyInstance, payload: JwtPayload): string {
  return fastify.jwt.sign(payload, { expiresIn: '7d' })
}

export async function verifyAuthToken(
  fastify: FastifyInstance,
  prisma: PrismaClient,
  token: string
): Promise<JwtPayload> {
  const payload = fastify.jwt.verify<JwtPayload>(token)

  const user = await prisma.user.findUnique({
    where: { id: payload.userId },
    select: { tokenVersion: true },
  })
  console.log('user : ' + user + '\ntokenVersion : ' + user?.tokenVersion + "\npayload TV : " + payload.tokenVersion)
  if (!user || user.tokenVersion !== payload.tokenVersion) {
    throw new Error('TOKEN_REVOKED')
  }

  return payload
}
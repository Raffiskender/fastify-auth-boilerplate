import { FastifyRequest, FastifyReply } from 'fastify'
import { verifyAuthToken } from '../services/authToken.service.js'
import { Errors } from '../errors/AppError.js'

export async function verifyAuth(request: FastifyRequest, reply: FastifyReply) {
  const token = request.cookies['authToken']

  if (!token) throw Errors.UNAUTHORIZED

  try {
    const payload = await verifyAuthToken(request.server, request.server.prisma, token)
    console.log('payload:', payload)
    request.user = payload
  } catch (e) {
    console.log('erreur:', e)
    throw Errors.UNAUTHORIZED
  }
}
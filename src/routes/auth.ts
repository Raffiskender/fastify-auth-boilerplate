import { FastifyInstance } from 'fastify'
import { RegisterSchema, LoginSchema } from '../schemas/auth.schema.js'
import { registerUser, loginUser, logoutUser } from '../services/auth.service.js'
import { googleLoginOrRegister } from '../services/google.service.js'
import { GoogleAuthSchema } from '../schemas/google.schema.js'
import { signAuthToken } from '../services/authToken.service.js'
import { verifyAuth } from '../middleware/verifyAuth.js'
import { Errors } from '../errors/AppError.js'

export default async function authRoutes(fastify: FastifyInstance) {

  fastify.post('/auth/register', async (request, reply) => {
    const body = RegisterSchema.parse(request.body)
    const lang = request.headers['accept-language']
      ?.split(',')[0]
      .split('-')[0] as 'fr' | 'en'
    const validLang = ['fr', 'en'].includes(lang) ? lang : 'fr'
    const { user } = await registerUser(fastify.prisma, fastify.mailer, body, validLang)
    const token = signAuthToken(fastify, { userId: user.id, tokenVersion: 0 })
    reply.setCookie('authToken', token, {
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    return reply.status(201).send({ user })
  })

  fastify.post('/auth/login', async (request, reply) => {
    const body = LoginSchema.parse(request.body)
    const { user } = await loginUser(fastify.prisma, body)
    const token = signAuthToken(fastify, { userId: user.id, tokenVersion: user.tokenVersion })
    reply.setCookie('authToken', token, {
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    return reply.status(200).send({ user })
  })

  fastify.post('/auth/logout', { preHandler: verifyAuth }, async (request, reply) => {
    await logoutUser(fastify.prisma, request.user.userId)
    reply.clearCookie('authToken', { path: '/' })
    return reply.status(200).send({ success : true })
  })

  fastify.post('/auth/google', async (request, reply) => {
    const { access_token } = GoogleAuthSchema.parse(request.body)
    const lang = request.headers['accept-language']
      ?.split(',')[0]
      .split('-')[0] as 'fr' | 'en'
    const validLang = ['fr', 'en'].includes(lang) ? lang : 'fr'
    const { user } = await googleLoginOrRegister(fastify.prisma, fastify.mailer, access_token, validLang)
    
    if (!user) throw Errors.USER_NOT_FOUND
    const token = signAuthToken(fastify, { userId: user.id, tokenVersion: user.tokenVersion })
    reply.setCookie('authToken', token, {
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })
    return reply.status(200).send({ user })
  })

}
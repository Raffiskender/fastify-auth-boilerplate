import Fastify from 'fastify'
import cookie from '@fastify/cookie'
import jwt from '@fastify/jwt'
import prismaPlugin from './plugins/prisma.js'
import mailerPlugin from './plugins/mailer.js'
import authRoutes from './routes/auth.js'
import userRoutes from './routes/users.js'
import errorHandler from './plugins/errorHandler.js'
import cronJobs from './plugins/cronJobs.js'

export default function buildApp() {
  const app = Fastify({ logger: true })

  app.register(errorHandler)
  app.register(cookie)
  app.register(jwt, {
    secret: process.env.JWT_SECRET!,
  })
  app.register(prismaPlugin)
  app.register(mailerPlugin)
  app.register(cronJobs)

  app.register(authRoutes, { prefix: '/api' })
  app.register(userRoutes, { prefix: '/api' })

  app.get('/health', async () => ({ status: 'ok' }))

  return app
}
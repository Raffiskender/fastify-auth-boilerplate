import fp from 'fastify-plugin'
import { FastifyInstance } from 'fastify'
import { ZodError } from 'zod'
import { AppError } from '../errors/AppError.js'

export default fp(async (fastify: FastifyInstance) => {
  fastify.setErrorHandler((error, request, reply) => {
    // Erreur Zod
    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        details: error.issues.map((e) => ({
          field: e.path.join('.'),
          message: e.message,
        })),
      })
    }

    // Erreur métier
    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
      })
    }

    // Erreur inconnue
    fastify.log.error(error)
    return reply.status(500).send({
      error: 'INTERNAL_ERROR',
      message: 'Une erreur interne est survenue.',
    })
  })
})
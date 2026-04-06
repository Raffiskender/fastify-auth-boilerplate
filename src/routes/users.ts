import { FastifyInstance } from 'fastify'
import { Errors } from '../errors/AppError'
import { confirmEmail } from '../services/user.service'
import { verifyAuth } from '../middleware/verifyAuth'
import { UpdateDisplayNameSchema, ChangePasswordSchema, PasswordRecoveryRequestSchema, ConfirmPasswordRecoverySchema } from '../schemas/user.schema.js'
import { updateDisplayName } from '../services/user.service.js'
import { passwordRecoveryRequest, confirmPasswordRecovery, changePassword } from '../services/passwordManagement.service.js'
import { EmailChangeRequestSchema } from '../schemas/user.schema.js'
import { emailChangeRequest, emailChangeConfirm, emailRollback } from '../services/emailChange.service.js'
import { scheduleAccountDeletion, cancelAccountDeletion } from '../services/accountDeletion.service.js'

export default async function userRoutes(fastify: FastifyInstance) {


  fastify.get('/user/confirm', async (request, reply) => {
    const { token } = request.query as { token?: string }

    if (!token) {
      throw Errors.INVALID_TOKEN
    }

    const result = await confirmEmail(fastify.prisma, token)
    return reply.status(200).send(result)
  })

  fastify.patch('/user/display-name', { preHandler: verifyAuth }, async (request, reply) => {
    const body = UpdateDisplayNameSchema.parse(request.body)
    const user = await updateDisplayName(fastify.prisma, request.user.userId, body)
    return reply.status(200).send({ user })
  })

  fastify.post('/user/pwd-recovery-request', async (request, reply) => {
    const { email } = PasswordRecoveryRequestSchema.parse(request.body) 
    if (!email) throw Errors.VALIDATION_ERROR

    const lang = request.headers['accept-language']
      ?.split(',')[0]
      .split('-')[0] as 'fr' | 'en'
    const validLang = ['fr', 'en'].includes(lang) ? lang : 'fr'

    await passwordRecoveryRequest(fastify.prisma, fastify.mailer, email, validLang)

    return reply.status(200).send({
      success: true,
    })
  })

  fastify.post('/user/pwd-recovery', async (request, reply) => {
    const { token, newPassword } = ConfirmPasswordRecoverySchema.parse(request.body)
    if (!token || !newPassword) throw Errors.VALIDATION_ERROR
    await confirmPasswordRecovery(fastify.prisma, token, newPassword)

    return reply.status(200).send({ success : true })
  })
  
  fastify.patch('/user/pwd-change', { preHandler: verifyAuth }, async (request, reply) => {
    const { oldPassword, newPassword } = ChangePasswordSchema.parse(request.body) 
    if (!oldPassword || !newPassword) throw Errors.VALIDATION_ERROR

    const newToken = await changePassword(fastify.prisma, fastify, request.user.userId, oldPassword, newPassword)

    reply.setCookie('authToken', newToken, {
      httpOnly: true,
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    })

    return reply.status(200).send({ success : true })
  })

  fastify.post('/user/email-change-request', { preHandler: verifyAuth }, async (request, reply) => {
    const { newEmail } = EmailChangeRequestSchema.parse(request.body)
    const lang = request.headers['accept-language']
      ?.split(',')[0]
      .split('-')[0] as 'fr' | 'en'
    const validLang = ['fr', 'en'].includes(lang) ? lang : 'fr'

    await emailChangeRequest(fastify.prisma, fastify.mailer, request.user.userId, newEmail, validLang)

    return reply.status(200).send({ success : true })
  })

  fastify.get('/user/email-change-confirm', async (request, reply) => {
    const { token } = request.query as { token?: string }
    if (!token) throw Errors.INVALID_TOKEN

    await emailChangeConfirm(fastify.prisma, token)

    return reply.status(200).send({ success : true })
  })

  fastify.get('/user/email-change-rollback', async (request, reply) => {
    const { token } = request.query as { token?: string }
    if (!token) throw Errors.INVALID_TOKEN

    await emailRollback(fastify.prisma, token)

    return reply.status(200).send({ success : true })
  })

  fastify.delete('/user/account', { preHandler: verifyAuth }, async (request, reply) => {
    await scheduleAccountDeletion(fastify.prisma, fastify.mailer, request.user.userId)
    return reply.status(200).send({ success : true })
  })

  fastify.get('/user/delete-cancel', async (request, reply) => {
    const { token } = request.query as { token?: string }
    if (!token) throw Errors.INVALID_TOKEN

    await cancelAccountDeletion(fastify.prisma, token)
    return reply.status(200).send({ success : true })
  })
}
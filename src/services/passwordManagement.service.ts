import argon2 from 'argon2'
import { Transporter } from 'nodemailer'
import { PrismaClient } from '../generated/prisma/client.js'
import { Errors } from '../errors/AppError.js'
import { createActionToken, consumeActionToken } from './actionToken.service.js'
import { sendPasswordChangeRequestEmail } from './mailing.service.js'
import { FastifyInstance } from 'fastify'
import { signAuthToken } from './authToken.service.js'

export async function passwordRecoveryRequest(
  prisma: PrismaClient,
  mailer: Transporter,
  email: string,
  lang: 'fr' | 'en' = 'fr'
  ): Promise<void> {
  const user = await prisma.user.findUnique({ where: { email } })

  if (!user) return // Réponse neutre
  if (user.googleId) return

  const token = await createActionToken(prisma, user.id, 'password-change', 60)

  await sendPasswordChangeRequestEmail(mailer, user.email, token, lang)
}

export async function confirmPasswordRecovery(
  prisma: PrismaClient,
  token: string,
  newPassword: string
  ): Promise<void> {
  const actionToken = await consumeActionToken(prisma, token, 'password-change')

  const passwordHash = await argon2.hash(newPassword)

  await prisma.user.update({
    where: { id: actionToken.userId },
    data: { passwordHash },
  })
}

export async function changePassword(
  prisma: PrismaClient,
  fastify: FastifyInstance,
  userId: string,
  oldPassword: string,
  newPassword: string
): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true, tokenVersion: true },
  })

  if (!user) throw Errors.USER_NOT_FOUND
  if (!user.passwordHash) throw Errors.UNAUTHORIZED
  
  const isValid = await argon2.verify(user.passwordHash, oldPassword)
  if (!isValid) throw Errors.INVALID_CREDENTIALS

  const passwordHash = await argon2.hash(newPassword)
  const newTokenVersion = user.tokenVersion + 1

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash, tokenVersion: newTokenVersion },
  })

  return signAuthToken(fastify, { userId, tokenVersion: newTokenVersion })
}
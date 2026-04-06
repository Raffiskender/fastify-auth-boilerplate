import argon2 from 'argon2'
import crypto from 'crypto'
import { PrismaClient } from '../generated/prisma/client.js'
import { Transporter } from 'nodemailer'
import { RegisterInput, LoginInput } from '../schemas/auth.schema.js'
import { sendConfirmationMail } from './mailing.service.js'
import { createActionToken } from './actionToken.service.js'
import { Errors } from '../errors/AppError.js'
import { generateGravatarUrl } from './avatar.service.js'

export async function registerUser(
  prisma: PrismaClient,
  mailer: Transporter,
  input: RegisterInput,
  lang: 'fr' | 'en' = 'fr'
) {
  const existing = await prisma.user.findUnique({ where: { email: input.email } })
  if (existing) throw Errors.EMAIL_TAKEN

  const passwordHash = await argon2.hash(input.password)
  const displayName = input.email.split('@')[0]

  const user = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      email: input.email,
      passwordHash,
      displayName,
      avatar: generateGravatarUrl(input.email),
    },
    select: {
      id: true,
      email: true,
      displayName: true,
      avatar:true,
      isConfirmed: true,
      createdAt: true,
    },
  })

  const confirmToken = await createActionToken(prisma, user.id, 'email-confirm', 1440)
  await sendConfirmationMail(mailer, user.email, confirmToken, lang)

  await prisma.userPreference.create({
    data: {
      id: crypto.randomUUID(),
      userId: user.id,
      language: lang,
      theme: 'light',
    },
  })

  return { user }
}

export async function loginUser(prisma: PrismaClient, input: LoginInput) {
  const user = await prisma.user.findUnique({ where: { email: input.email } })
  if (!user) throw Errors.INVALID_CREDENTIALS
  if (!user.passwordHash) throw Errors.INVALID_CREDENTIALS

  const valid = await argon2.verify(user.passwordHash, input.password)
  if (!valid) throw Errors.INVALID_CREDENTIALS
  if (user.scheduledDeletionAt) throw Errors.ACCOUNT_PENDING_DELETION

  return {
    user: {
      id: user.id,
      email: user.email,
      displayName: user.displayName,
      avatar: user.avatar,
      isConfirmed: user.isConfirmed,
      createdAt: user.createdAt,
      tokenVersion: user.tokenVersion,
    },
  }
}

export async function logoutUser(prisma: PrismaClient, userId: string) {
  await prisma.user.update({
    where: { id: userId },
    data: { tokenVersion: { increment: 1 } },
  })
}
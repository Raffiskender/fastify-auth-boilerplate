import crypto from 'crypto'
import { PrismaClient } from '../generated/prisma/client.js'
import { Transporter } from 'nodemailer'
import { Errors } from '../errors/AppError.js'
import { generateGravatarUrl } from './avatar.service.js'
import { sendConfirmationMail } from './mailing.service.js'
import { createActionToken } from './actionToken.service.js'

interface GoogleUserInfo {
  sub: string
  email: string
  name: string
  picture: string
  email_verified: boolean
}

async function verifyGoogleToken(accessToken: string): Promise<GoogleUserInfo> {
  const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })

  if (!res.ok) throw Errors.INVALID_GOOGLE_TOKEN

  return res.json() as Promise<GoogleUserInfo>
}

export async function googleLoginOrRegister(
  prisma: PrismaClient,
  mailer: Transporter,
  accessToken: string,
  lang: 'fr' | 'en' = 'fr'
) {
  const googleUser = await verifyGoogleToken(accessToken)

  const existing = await prisma.user.findFirst({
    where: {
      OR: [
        { googleId: googleUser.sub },
        { email: googleUser.email },
      ],
    },
  })

  // Email en DB mais compte classique => merge requis, on ne fait rien
  if (existing && !existing.googleId) {
    return { mergeRequired: true as const }
  }

  // Compte google existant
  if (existing && existing.googleId) {
    if (existing.scheduledDeletionAt) throw Errors.ACCOUNT_PENDING_DELETION

    return {
      mergeRequired: false as const,
      user: {
        id: existing.id,
        email: existing.email,
        displayName: existing.displayName,
        avatar: existing.avatar,
        isConfirmed: existing.isConfirmed,
        createdAt: existing.createdAt,
        tokenVersion: existing.tokenVersion,
      },
    }
  }

  // Nouveau user Google
  const isConfirmed = googleUser.email_verified

  const newUser = await prisma.user.create({
    data: {
      id: crypto.randomUUID(),
      email: googleUser.email,
      googleId: googleUser.sub,
      displayName: googleUser.name,
      avatar: googleUser.picture,
      passwordHash: null,
      isConfirmed,
    },
    select: {
      id: true,
      email: true,
      displayName: true,
      avatar: true,
      isConfirmed: true,
      createdAt: true,
      tokenVersion: true,
    },
  })

  await prisma.userPreference.create({
    data: {
      id: crypto.randomUUID(),
      userId: newUser.id,
      language: lang,
      theme: 'light',
    },
  })

  if (!isConfirmed) {
    const confirmToken = await createActionToken(prisma, newUser.id, 'email-confirm', 1440)
    await sendConfirmationMail(mailer, newUser.email, confirmToken, lang)
  }

  return {
    mergeRequired: false as const,
    user: {
      ...newUser,
      tokenVersion: 0,
    },
  }
}
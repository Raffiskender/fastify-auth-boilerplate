import { PrismaClient } from '../generated/prisma/client.js'
import { Transporter } from 'nodemailer'
import { Errors } from '../errors/AppError.js'
import { createActionToken, consumeActionToken } from './actionToken.service.js'
import { sendEmailChangeConfirmation, sendEmailChangeWarning } from './mailing.service.js'

export async function emailChangeRequest(
  prisma: PrismaClient,
  mailer: Transporter,
  userId: string,
  newEmail: string,
  lang: 'fr' | 'en' = 'fr'
): Promise<void> {

  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw Errors.USER_NOT_FOUND
  
  if (newEmail === user.email) throw Errors.EMAIL_ALREADY_YOURS
  
  const emailTaken = await prisma.user.findUnique({ where: { email: newEmail } })
  if (emailTaken) throw Errors.EMAIL_ALREADY_USED

  // On stocke le nouvel email dans emailSwap, valable 15 min
  await prisma.user.update({
    where: { id: userId },
    data: { emailSwap: newEmail, emailSwapAt: new Date() },
  })

  // Token de confirmation pour la nouvelle boite (15 min)
  const confirmToken = await createActionToken(prisma, userId, 'email-change-confirm', 15)

  // Token de rollback pour l'ancienne boite (24h)
  const rollbackToken = await createActionToken(prisma, userId, 'email-change-rollback', 1440)

  // Mail d'avertissement à l'ancienne adresse
  await sendEmailChangeWarning(mailer, user.email, user.displayName, rollbackToken, lang)

  // Mail de confirmation à la nouvelle adresse
  await sendEmailChangeConfirmation(mailer, newEmail, user.displayName, confirmToken, lang)
}

export async function emailChangeConfirm(
  prisma: PrismaClient,
  token: string
): Promise<void> {
  const actionToken = await consumeActionToken(prisma, token, 'email-change-confirm')

  const user = await prisma.user.findUnique({
    where: { id: actionToken.userId },
    select: { emailSwap: true, emailSwapAt: true },
  })

  if (!user?.emailSwap || !user.emailSwapAt) throw Errors.INVALID_TOKEN

  // Vérification fenêtre 15 min
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000)
  if (user.emailSwapAt < fifteenMinutesAgo) throw Errors.TOKEN_EXPIRED

  // Permutation : le nouvel email devient l'email principal
  // l'ancien email va dans emailSwap pour le rollback (24h)
  const currentEmail = await prisma.user.findUnique({
    where: { id: actionToken.userId },
    select: { email: true },
  })

  await prisma.user.update({
    where: { id: actionToken.userId },
    data: {
      email: user.emailSwap,
      emailSwap: currentEmail!.email,
      emailSwapAt: new Date(),
    },
  })
}

export async function emailRollback(
  prisma: PrismaClient,
  token: string
): Promise<void> {
  const actionToken = await consumeActionToken(prisma, token, 'email-change-rollback')

  const user = await prisma.user.findUnique({
    where: { id: actionToken.userId },
    select: { emailSwap: true, emailSwapAt: true },
  })

  if (!user?.emailSwap || !user.emailSwapAt) throw Errors.INVALID_TOKEN

  // Vérification fenêtre 24h
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000)
  if (user.emailSwapAt < twentyFourHoursAgo) throw Errors.TOKEN_EXPIRED

  // On remet l'ancien email en place et on nettoie
  await prisma.user.update({
    where: { id: actionToken.userId },
    data: {
      email: user.emailSwap,
      emailSwap: null,
      emailSwapAt: null,
    },
  })
}
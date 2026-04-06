import { PrismaClient } from '../generated/prisma/client.js'
import { Transporter } from 'nodemailer'
import { Errors } from '../errors/AppError.js'
import { createActionToken, consumeActionToken } from './actionToken.service.js'
import { sendAccountDeletionWarning } from './mailing.service.js'

export async function scheduleAccountDeletion(
  prisma: PrismaClient,
  mailer: Transporter,
  userId: string,
  lang: 'fr' | 'en' = 'fr'
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw Errors.USER_NOT_FOUND
  if (user.scheduledDeletionAt) throw Errors.ACCOUNT_ALREADY_PENDING_DELETION

  const scheduledDeletionAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

  await prisma.user.update({
    where: { id: userId },
    data: { scheduledDeletionAt },
  })

  const cancelToken = await createActionToken(prisma, userId, 'delete-cancel', 7 * 24 * 60)

  await sendAccountDeletionWarning(mailer, user.email, user.displayName, cancelToken, lang)
}

export async function cancelAccountDeletion(
  prisma: PrismaClient,
  token: string
): Promise<void> {
  const actionToken = await consumeActionToken(prisma, token, 'delete-cancel')

  const user = await prisma.user.findUnique({
    where: { id: actionToken.userId },
    select: { scheduledDeletionAt: true },
  })

  if (!user?.scheduledDeletionAt) throw Errors.INVALID_TOKEN

  await prisma.user.update({
    where: { id: actionToken.userId },
    data: { scheduledDeletionAt: null },
  })
}
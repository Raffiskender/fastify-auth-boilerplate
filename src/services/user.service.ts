import { PrismaClient } from '../generated/prisma/client.js'
import { Errors } from '../errors/AppError.js'
import { UpdateDisplayNameInput } from '../schemas/user.schema.js'

export async function confirmEmail(prisma: PrismaClient, token: string) {
  const actionToken = await prisma.actionToken.findUnique({
    where: { token },
  })

  if (!actionToken || actionToken.type !== 'email-confirm') {
    throw Errors.INVALID_TOKEN
  }

  if (actionToken.expiresAt < new Date()) {
    throw Errors.TOKEN_EXPIRED
  }

  const user = await prisma.user.findUnique({
    where: { id: actionToken.userId },
    select: { isConfirmed: true },
  })

  if (user?.isConfirmed) {
    throw Errors.ALREADY_CONFIRMED
  }
  
  await prisma.$transaction([
    prisma.user.update({
      where: { id: actionToken.userId },
      data: { isConfirmed: true },
    }),
    prisma.actionToken.delete({
      where: { id: actionToken.id },
    }),
  ])

  return { success: true }
}

export async function updateDisplayName(
  prisma: PrismaClient,
  userId: string,
  input: UpdateDisplayNameInput
  ) {
  const user = await prisma.user.findUnique({ where: { id: userId } })
  if (!user) throw Errors.USER_NOT_FOUND

  return await prisma.user.update({
    where: { id: userId },
    data: { displayName: input.displayName },
    select: {
      id: true,
      email: true,
      displayName: true,
      avatar: true,
      isConfirmed: true,
      createdAt: true,
    },
  })
}
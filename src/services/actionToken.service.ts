import crypto from 'crypto'
import { PrismaClient } from '../generated/prisma/client.js'
import { Errors } from '../errors/AppError.js'

function generateToken(length = 32): string {
  return crypto.randomBytes(length).toString('hex')
}

function generateActionTokenExpiry(minutes = 1440): Date {
  const date = new Date()
  date.setMinutes(date.getMinutes() + minutes)
  return date
}

export async function createActionToken(
  prisma: PrismaClient,
  userId: string,
  type: string,
  expiryMinutes = 1440
): Promise<string> {
  const token = generateToken()
  await prisma.actionToken.create({
    data: {
      id: crypto.randomUUID(),
      userId,
      token,
      type,
      expiresAt: generateActionTokenExpiry(expiryMinutes),
    },
  })
  return token
}

export async function consumeActionToken(
  prisma: PrismaClient,
  token: string,
  type: string
) {
  const actionToken = await prisma.actionToken.findUnique({ where: { token } })

  if (!actionToken || actionToken.type !== type) throw Errors.INVALID_TOKEN
  if (actionToken.expiresAt < new Date()) throw Errors.INVALID_TOKEN

  await prisma.actionToken.delete({
    where: { token },
  })

  return actionToken
}
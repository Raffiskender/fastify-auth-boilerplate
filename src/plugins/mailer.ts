import fp from 'fastify-plugin'
import { FastifyInstance } from 'fastify'
import nodemailer, { Transporter } from 'nodemailer'

declare module 'fastify' {
  interface FastifyInstance {
    mailer: Transporter
  }
}

export default fp(async (fastify: FastifyInstance) => {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  })

  fastify.decorate('mailer', transporter)
})
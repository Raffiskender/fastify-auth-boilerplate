import fp from 'fastify-plugin'
import { FastifyInstance } from 'fastify'
import cron from 'node-cron'

export default fp(async (fastify: FastifyInstance) => {
  // Cleaning all nights at 2am
  cron.schedule('0 2 * * *', async () => {
    fastify.log.info('Cron: démarrage du nettoyage nocturne')

    // Suppression des comptes dont la date de suppression est dépassée
    const deletedAccounts = await fastify.prisma.user.deleteMany({
      where: {
        scheduledDeletionAt: { lte: new Date() },
      },
    })
    fastify.log.info(`Cron: ${deletedAccounts.count} compte(s) supprimé(s)`)

    // Nettoyage des tokens expirés
    const deletedTokens = await fastify.prisma.actionToken.deleteMany({
      where: {
        expiresAt: { lte: new Date() },
      },
    })
    fastify.log.info(`Cron: ${deletedTokens.count} token(s) expiré(s) supprimé(s)`)
  })
})
import { Transporter } from 'nodemailer'

type Lang = 'fr' | 'en'

const templates = {
  fr: (url: string) => ({
    subject: 'Merci de confirmer votre e-mail',
    html: `
      <html><body>
        <p>Bienvenue sur le gestionnaire de listes !</p>
        <p>
          Pour pouvoir utiliser le site, vous devez confirmer votre adresse mail sous 7 jours en cliquant sur
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            ce lien
          </a>.
        </p>
      </body></html>
    `,
  }),
  en: (url: string) => ({
    subject: 'Please confirm your email address',
    html: `
      <html><body>
        <p>Welcome to the list manager!</p>
        <p>
          To start using the site, please confirm your email address within 7 days by clicking
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            this link
          </a>.
        </p>
      </body></html>
    `,
  }),
}

export async function sendConfirmationMail(
  mailer: Transporter,
  email: string,
  token: string,
  lang: Lang = 'fr'
): Promise<void> {
  const url = `${process.env.FRONT_URL}/${lang}/confirm?token=${token}`
  const { subject, html } = templates[lang](url)

  await mailer.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject,
    html,
  })
}

const passwordChangeTemplates = {
  fr: (url: string) => ({
    subject: 'Réinitialisation de votre mot de passe',
    html: `
      <html><body>
        <p>Vous avez demandé une réinitialisation de votre mot de passe.</p>
        <p>
          Cliquez sur
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            ce lien
          </a>
          pour choisir un nouveau mot de passe. Ce lien expire dans 60 minutes.
        </p>
        <p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
      </body></html>
    `,
  }),
  en: (url: string) => ({
    subject: 'Reset your password',
    html: `
      <html><body>
        <p>You requested a password reset.</p>
        <p>
          Click
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            this link
          </a>
          to choose a new password. This link expires in 60 minutes.
        </p>
        <p>If you did not request this, please ignore this email.</p>
      </body></html>
    `,
  }),
}

export async function sendPasswordChangeRequestEmail(
  mailer: Transporter,
  email: string,
  token: string,
  lang: Lang = 'fr'
): Promise<void> {
  const url = `${process.env.FRONT_URL}/${lang}/reset-pwd?token=${token}`
  const { subject, html } = passwordChangeTemplates[lang](url)
  await mailer.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject,
    html,
  })
}

const emailChangeWarningTemplates = {
  fr: (url: string) => ({
    subject: 'Demande de changement d\'adresse email',
    html: `
      <html><body>
        <p>Une demande de changement d'adresse email a été effectuée sur votre compte.</p>
        <p>
          Si vous n'êtes pas à l'origine de cette demande, annulez-la immédiatement en cliquant sur
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            ce lien
          </a>.
          Ce lien est valable 24 heures.
        </p>
      </body></html>
    `,
  }),
  en: (url: string) => ({
    subject: 'Email address change request',
    html: `
      <html><body>
        <p>A request to change your email address was made on your account.</p>
        <p>
          If you did not request this, cancel it immediately by clicking
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            this link
          </a>.
          This link is valid for 24 hours.
        </p>
      </body></html>
    `,
  }),
}

const emailChangeConfirmationTemplates = {
  fr: (url: string) => ({
    subject: 'Confirmez votre nouvelle adresse email',
    html: `
      <html><body>
        <p>Pour finaliser le changement de votre adresse email, cliquez sur
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            ce lien
          </a>.
          Ce lien expire dans 15 minutes.
        </p>
      </body></html>
    `,
  }),
  en: (url: string) => ({
    subject: 'Confirm your new email address',
    html: `
      <html><body>
        <p>To complete your email address change, click
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            this link
          </a>.
          This link expires in 15 minutes.
        </p>
      </body></html>
    `,
  }),
}

export async function sendEmailChangeWarning(
  mailer: Transporter,
  email: string,
  displayName: string,
  token: string,
  lang: Lang = 'fr'
): Promise<void> {
  const url = `${process.env.FRONT_URL}/${lang}/email-rollback?token=${token}`
  const { subject, html } = emailChangeWarningTemplates[lang](url)
  await mailer.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject,
    html,
  })
}

export async function sendEmailChangeConfirmation(
  mailer: Transporter,
  email: string,
  displayName: string,
  token: string,
  lang: Lang = 'fr'
): Promise<void> {
  const url = `${process.env.FRONT_URL}/${lang}/email-change-confirm?token=${token}`
  const { subject, html } = emailChangeConfirmationTemplates[lang](url)
  await mailer.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject,
    html,
  })
}

const accountDeletionTemplates = {
  fr: (url: string) => ({
    subject: 'Suppression de votre compte',
    html: `
      <html><body>
        <p>Votre compte a été programmé pour être supprimé dans 7 jours.</p>
        <p>
          Si vous souhaitez annuler cette suppression, cliquez sur
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            ce lien
          </a>.
          Ce lien est valable 7 jours.
        </p>
        <p>Sans action de votre part, votre compte sera définitivement supprimé.</p>
      </body></html>
    `,
  }),
  en: (url: string) => ({
    subject: 'Account deletion scheduled',
    html: `
      <html><body>
        <p>Your account has been scheduled for deletion in 7 days.</p>
        <p>
          If you wish to cancel this deletion, click
          <a href="${url}" style="font-size:1.2em;color:blueviolet;">
            this link
          </a>.
          This link is valid for 7 days.
        </p>
        <p>If you do nothing, your account will be permanently deleted.</p>
      </body></html>
    `,
  }),
}

export async function sendAccountDeletionWarning(
  mailer: Transporter,
  email: string,
  displayName: string,
  token: string,
  lang: Lang = 'fr'
): Promise<void> {
  const url = `${process.env.FRONT_URL}/${lang}/delete-cancel?token=${token}`
  const { subject, html } = accountDeletionTemplates[lang](url)
  await mailer.sendMail({
    from: process.env.MAIL_FROM,
    to: email,
    subject,
    html,
  })
}
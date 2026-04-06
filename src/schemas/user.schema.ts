import { z } from 'zod'
import { passwordSchema } from './shared.schema'

export const UpdateDisplayNameSchema = z.object({
  displayName: z.string().min(2).max(32),
})

export type UpdateDisplayNameInput = z.infer<typeof UpdateDisplayNameSchema>

export const ChangePasswordSchema = z.object({
  oldPassword: z.string().min(1, { error: 'L\'ancien mot de passe est requis.' }),
  newPassword: passwordSchema,
})

export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>

export const PasswordRecoveryRequestSchema = z.object({
  email: z.email({ error: 'Adresse email invalide.' }),
})

export type PasswordRecoveryRequestInput = z.infer<typeof PasswordRecoveryRequestSchema>

export const ConfirmPasswordRecoverySchema = z.object({
  token: z.string().min(1, { error: 'Le token est requis.' }),
  newPassword: passwordSchema,
})

export type ConfirmPasswordRecoveryInput = z.infer<typeof ConfirmPasswordRecoverySchema>

export const EmailChangeRequestSchema = z.object({
  newEmail: z.email({ error: 'Adresse email invalide.' }),
})

export type EmailChangeRequestInput = z.infer<typeof EmailChangeRequestSchema>
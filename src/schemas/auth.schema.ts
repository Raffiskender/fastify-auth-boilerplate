import { z } from 'zod'
import { passwordSchema } from './shared.schema.js'

export const RegisterSchema = z.object({
  email: z.email({ error: 'Adresse email invalide.' }),
  password: passwordSchema
})

export type RegisterInput = z.infer<typeof RegisterSchema>

export const LoginSchema = z.object({
  email: z.email({ error: 'Adresse email invalide.' }),
  password: z.string().min(1, { error: 'Le mot de passe est requis.' }),
})

export type LoginInput = z.infer<typeof LoginSchema>

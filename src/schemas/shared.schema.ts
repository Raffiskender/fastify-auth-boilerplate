import { z } from 'zod'

export const passwordSchema = z
  .string()
  .regex(/^.{8,22}$/, { error: 'Le mot de passe doit contenir entre 8 et 22 caractères.' })
  .regex(/[^A-Za-z0-9]/, { error: 'Le mot de passe doit contenir au moins un caractère spécial.' })
  .regex(/[A-Z]/, { error: 'Le mot de passe doit contenir au moins une majuscule.' })
  .regex(/[a-z]/, { error: 'Le mot de passe doit contenir au moins une minuscule.' })
  .regex(/\d/, { error: 'Le mot de passe doit contenir au moins un chiffre.' })
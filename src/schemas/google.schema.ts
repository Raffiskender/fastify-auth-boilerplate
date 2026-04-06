import { z } from 'zod'

export const GoogleAuthSchema = z.object({
  access_token: z.string().min(1),
})

export type GoogleAuthInput = z.infer<typeof GoogleAuthSchema>
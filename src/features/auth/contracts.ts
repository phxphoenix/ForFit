import { z } from "zod";

export const RegisterInputSchema = z.object({
  email: z
    .string({ required_error: "Podaj adres e-mail." })
    .trim()
    .email("Podaj poprawny adres e-mail.")
    .max(254, "Adres e-mail jest zbyt długi.")
    .transform((value) => value.toLowerCase()),
  password: z
    .string({ required_error: "Podaj hasło." })
    .min(8, "Hasło musi mieć co najmniej 8 znaków.")
    .max(128, "Hasło nie może przekraczać 128 znaków."),
  displayName: z
    .string({ required_error: "Podaj imię lub nazwę." })
    .trim()
    .min(2, "Imię musi mieć co najmniej 2 znaki.")
    .max(60, "Imię nie może przekraczać 60 znaków."),
});

export type RegisterInput = z.infer<typeof RegisterInputSchema>;

export const LoginInputSchema = z.object({
  email: z
    .string({ required_error: "Podaj adres e-mail." })
    .trim()
    .email("Podaj poprawny adres e-mail.")
    .max(254, "Adres e-mail jest zbyt długi.")
    .transform((value) => value.toLowerCase()),
  password: z
    .string({ required_error: "Podaj hasło." })
    .min(1, "Podaj hasło.")
    .max(128, "Hasło jest zbyt długie."),
});

export type LoginInput = z.infer<typeof LoginInputSchema>;

export type AuthUserDto = {
  id: string;
  email: string;
  displayName: string;
  isDemo: boolean;
  createdAt: string;
};

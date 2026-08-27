export function traduzErroAuth(raw: unknown): string {
  const msg = (raw instanceof Error ? raw.message : String(raw ?? "")).toLowerCase();

  if (msg.includes("invalid login credentials")) return "Email ou palavra-passe incorrectos.";
  if (msg.includes("email not confirmed"))
    return "Ainda não confirmou o email. Verifique a sua caixa de entrada.";
  if (msg.includes("user already registered") || msg.includes("already been registered"))
    return "Já existe uma conta com este email. Tente entrar.";
  if (msg.includes("known to be weak") || msg.includes("pwned"))
    return "Esta palavra-passe é demasiado comum. Escolha uma mais forte (misture letras, números e símbolos).";
  if (msg.includes("password should be at least"))
    return "A palavra-passe deve ter pelo menos 6 caracteres.";
  if (msg.includes("unable to validate email") || msg.includes("invalid email"))
    return "Endereço de email inválido.";
  if (msg.includes("over_email_send_rate_limit") || msg.includes("rate limit"))
    return "Muitas tentativas. Aguarde alguns minutos e tente novamente.";
  if (msg.includes("same_password") || msg.includes("should be different"))
    return "A nova palavra-passe tem de ser diferente da anterior.";
  if (msg.includes("failed to fetch") || msg.includes("network"))
    return "Sem ligação à internet. Tente novamente.";
  if (msg.includes("auth session missing"))
    return "A sessão expirou. Peça um novo link de recuperação.";
  return raw instanceof Error && raw.message ? raw.message : "Ocorreu um erro. Tente novamente.";
}

export type ForcaSenha = { score: number; label: string; ok: boolean };

export function forcaSenha(pw: string): ForcaSenha {
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const fraca = ["123456", "password", "12345678", "qwerty", "angola123", "111111"];
  if (fraca.includes(pw.toLowerCase())) score = 0;
  const label = score <= 1 ? "Fraca" : score <= 3 ? "Média" : "Forte";
  return { score: Math.min(score, 5), label, ok: score >= 3 && pw.length >= 8 };
}

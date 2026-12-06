import { OAuth2Client } from "google-auth-library";

const client = new OAuth2Client();

/** Client ID público do Google. Sem ele, o botão de login não é exibido. */
export function getGoogleClientId(): string | null {
  const value = process.env.GOOGLE_CLIENT_ID?.trim();
  return value ? value : null;
}

export type GoogleIdentity = {
  sub: string;
  email: string;
  name: string | null;
  picture: string | null;
};

/**
 * Valida o ID token emitido pelo Google Identity Services.
 * A assinatura e o público (aud) são conferidos pela própria biblioteca,
 * portanto um token de outro site não é aceito.
 */
export async function verifyGoogleIdToken(idToken: string): Promise<GoogleIdentity> {
  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error("Login com Google ainda não foi configurado.");
  }

  const ticket = await client.verifyIdToken({ idToken, audience: clientId });
  const payload = ticket.getPayload();

  if (!payload?.sub || !payload.email) {
    throw new Error("Não foi possível validar a conta Google.");
  }
  if (payload.email_verified === false) {
    throw new Error("Confirme o e-mail da conta Google antes de entrar.");
  }

  return {
    sub: payload.sub,
    email: payload.email,
    name: payload.name ?? null,
    picture: payload.picture ?? null,
  };
}

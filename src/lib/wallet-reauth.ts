/**
 * wallet-reauth — WebAuthn re-authentication before destructive local actions.
 *
 * Gate on `forgetCredential`: the user must prove they still hold the same
 * authenticator that registered the wallet before the local credential is wiped.
 */

function base64UrlToBytes(s: string): Uint8Array<ArrayBuffer> {
  let b64 = s.replace(/-/g, '+').replace(/_/g, '/')
  while (b64.length % 4) b64 += '='
  const binary = atob(b64)
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Returns true only on a successful assertion with the stored credential. */
export async function reauthWithPasskey(cred: { id: string }): Promise<boolean> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false
  if (!window.PublicKeyCredential || !navigator.credentials?.get) return false
  if (!cred?.id) return false

  const challenge = new Uint8Array(new ArrayBuffer(16))
  crypto.getRandomValues(challenge)

  let credentialId: Uint8Array<ArrayBuffer>
  try {
    credentialId = base64UrlToBytes(cred.id)
  } catch {
    return false
  }

  try {
    const assertion = await navigator.credentials.get({
      publicKey: {
        challenge,
        rpId: window.location.hostname,
        allowCredentials: [{ id: credentialId, type: 'public-key' }],
        userVerification: 'required',
        timeout: 60_000,
      },
      mediation: 'required',
    } as CredentialRequestOptions)
    return assertion !== null
  } catch {
    return false
  }
}

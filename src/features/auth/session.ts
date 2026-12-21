/**
 * Authentication adapter. The backend owns tenants, roles and permissions; this module only
 * obtains a token proving who the user is.
 *  - mock (local dev): email-only login against the API's /dev/token endpoint
 *  - cognito (AWS): Hosted UI, authorization code + PKCE via oidc-client-ts; ID token as bearer
 * No AWS credentials or secrets ever reach the browser.
 */
import type { UserManager } from 'oidc-client-ts'
import { create } from 'zustand'

export type AuthProvider = 'mock' | 'cognito'
export const authProvider: AuthProvider =
  import.meta.env.VITE_AUTH_PROVIDER === 'cognito' ? 'cognito' : 'mock'

const MOCK_TOKEN_KEY = 'mercant.mock_token'

interface SessionState {
  authenticated: boolean
  setAuthenticated: (value: boolean) => void
}

export const useSession = create<SessionState>((set) => ({
  authenticated: authProvider === 'mock' && !!localStorage.getItem(MOCK_TOKEN_KEY),
  setAuthenticated: (authenticated) => set({ authenticated }),
}))

let userManager: UserManager | null = null
/** oidc-client-ts is loaded only in Cognito builds (keeps it out of the local/main bundle). */
async function cognito(): Promise<UserManager> {
  if (!userManager) {
    const { UserManager, WebStorageStateStore } = await import('oidc-client-ts')
    userManager = new UserManager({
      authority: import.meta.env.VITE_COGNITO_AUTHORITY,
      client_id: import.meta.env.VITE_COGNITO_CLIENT_ID,
      redirect_uri: `${window.location.origin}/auth/callback`,
      post_logout_redirect_uri: `${window.location.origin}/login`,
      response_type: 'code',
      scope: 'openid email profile',
      userStore: new WebStorageStateStore({ store: window.sessionStorage }),
      automaticSilentRenew: false,
    })
  }
  return userManager
}

export async function initSession(): Promise<void> {
  if (authProvider === 'cognito') {
    const user = await (await cognito()).getUser()
    useSession.getState().setAuthenticated(!!user && !user.expired)
  }
}

export async function getAccessToken(): Promise<string | null> {
  if (authProvider === 'mock') return localStorage.getItem(MOCK_TOKEN_KEY)
  const user = await (await cognito()).getUser()
  return user && !user.expired ? (user.id_token ?? null) : null
}

export async function signInMock(email: string): Promise<void> {
  const response = await fetch('/api/v1/dev/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email }),
  })
  if (!response.ok) throw new Error('Login failed. Check the email address.')
  const { access_token } = (await response.json()) as { access_token: string }
  localStorage.setItem(MOCK_TOKEN_KEY, access_token)
  useSession.getState().setAuthenticated(true)
}

export async function signInCognito(): Promise<void> {
  await (await cognito()).signinRedirect()
}

export async function completeCognitoSignIn(): Promise<void> {
  await (await cognito()).signinRedirectCallback()
  useSession.getState().setAuthenticated(true)
}

export async function signOut(): Promise<void> {
  useSession.getState().setAuthenticated(false)
  if (authProvider === 'mock') {
    localStorage.removeItem(MOCK_TOKEN_KEY)
    return
  }
  await (await cognito()).removeUser()
  const domain = import.meta.env.VITE_COGNITO_DOMAIN
  if (domain) {
    const params = new URLSearchParams({
      client_id: import.meta.env.VITE_COGNITO_CLIENT_ID,
      logout_uri: `${window.location.origin}/login`,
    })
    window.location.assign(`${domain}/logout?${params}`)
  }
}

export function handleUnauthorized(): void {
  if (authProvider === 'mock') localStorage.removeItem(MOCK_TOKEN_KEY)
  else void cognito().then((m) => m.removeUser())
  useSession.getState().setAuthenticated(false)
}

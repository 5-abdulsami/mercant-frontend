import createClient, { type Middleware } from 'openapi-fetch'
import { getAccessToken, handleUnauthorized } from '@/features/auth/session'
import type { components, paths } from './schema'

export type Schemas = components['schemas']

/** RFC 7807 problem+json returned by the API for every error. */
export interface Problem {
  type: string
  title: string
  status: number
  code: string
  detail?: string
  request_id?: string
  errors?: { loc: (string | number)[]; msg: string; type: string }[]
  [extension: string]: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly problem: Problem

  constructor(problem: Problem) {
    super(problem.detail ?? problem.title)
    this.name = 'ApiError'
    this.status = problem.status
    this.code = problem.code
    this.problem = problem
  }
}

const auth: Middleware = {
  async onRequest({ request }) {
    const token = await getAccessToken()
    if (token) request.headers.set('Authorization', `Bearer ${token}`)
    return request
  },
  async onResponse({ response }) {
    if (response.status === 401) handleUnauthorized()
    return response
  },
}

export const api = createClient<paths>({ baseUrl: '' })
api.use(auth)

/** Unwrap an openapi-fetch result: return data or throw a typed ApiError. */
export async function unwrap<T>(
  promise: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  let result: { data?: T; error?: unknown; response: Response }
  try {
    result = await promise
  } catch {
    throw new ApiError({
      type: 'network_error',
      title: 'Network error',
      status: 0,
      code: 'network_error',
      detail: 'Cannot reach the server. Check your internet connection and try again.',
    })
  }
  const { data, error, response } = result
  if (error !== undefined || !response.ok) {
    const problem =
      error && typeof error === 'object' && 'code' in error
        ? (error as Problem)
        : {
            type: 'unknown',
            title: response.statusText || 'Request failed',
            status: response.status,
            code: 'unknown',
          }
    throw new ApiError(problem)
  }
  return data as T
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) {
    const first = error.problem.errors?.[0]
    if (first) return `${first.loc.slice(1).join('.')}: ${first.msg}`
    return error.message
  }
  return error instanceof Error ? error.message : 'Something went wrong'
}

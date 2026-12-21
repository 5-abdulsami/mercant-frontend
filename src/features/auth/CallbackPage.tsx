import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import { ErrorAlert, FullPageSpinner } from '@/components/ui/misc'
import { completeCognitoSignIn } from './session'

export function CallbackPage() {
  const navigate = useNavigate()
  const [error, setError] = useState<unknown>(null)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    completeCognitoSignIn()
      .then(() => navigate('/', { replace: true }))
      .catch(setError)
  }, [navigate])

  return error ? <ErrorAlert error={error} className="m-6" /> : <FullPageSpinner />
}

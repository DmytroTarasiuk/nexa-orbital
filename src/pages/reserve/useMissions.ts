import { useCallback, useEffect, useState } from 'react'
import type { Mission } from '../../../shared/booking'
import { api, RequestError } from '../../lib/api'

type State =
  | { status: 'loading'; missions?: Mission[] }
  | { status: 'error'; error: RequestError; missions?: Mission[] }
  | { status: 'ready'; missions: Mission[] }

/** Departures with live seat counts. `reload()` refetches, keeping stale data visible meanwhile. */
export function useMissions() {
  const [state, setState] = useState<State>({ status: 'loading' })
  const [nonce, setNonce] = useState(0)

  useEffect(() => {
    const ctrl = new AbortController()
    setState((s) => ({ status: 'loading', missions: s.missions }))
    api
      .missions(ctrl.signal)
      .then(({ missions }) => setState({ status: 'ready', missions }))
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return
        const error = err instanceof RequestError ? err : new RequestError('unknown', 'Could not load departures.')
        setState((s) => ({ status: 'error', error, missions: s.missions }))
      })
    return () => ctrl.abort()
  }, [nonce])

  const reload = useCallback(() => setNonce((n) => n + 1), [])
  return { ...state, reload }
}

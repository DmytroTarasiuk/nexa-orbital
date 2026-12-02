import type { TierId } from '../../../shared/booking'
import type { FormValues } from './types'

const KEY = 'nexa.reservation.draft.v1'

export interface Draft {
  step: number
  tier: TierId
  values: Partial<FormValues>
  idempotencyKey: string
}

/** The in-progress reservation survives reloads within the tab, never across devices. */
export function loadDraft(): Draft | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as Draft) : null
  } catch {
    return null
  }
}

export function saveDraft(draft: Draft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft))
  } catch {
    // Storage full or disabled (private mode): the flow still works, just without resume.
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

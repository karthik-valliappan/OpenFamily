import type { Currency } from '../../lib/regional'
import type {
  FamilyMemberRow,
  UserProfile,
} from '../../types/family'

export interface FinancesPanelProps {
  currency: Currency
  familyId: string
  user: { id: string; email: string }
  members: FamilyMemberRow[]
  memberProfiles: Record<string, UserProfile>
  canWrite: boolean
  setStatusMessage: (message: string | null) => void
  setErrorMessage: (message: string | null) => void
}

export function memberLabel(
  userId: string,
  profiles: Record<string, UserProfile>,
): string {
  const profile = profiles[userId]
  return profile?.display_name || profile?.email || userId
}

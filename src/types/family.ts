export type FamilyRole = 'family_admin' | 'adult_member' | 'viewer'

export type MemberStatus = 'active' | 'removed'

export type InvitationStatus = 'pending' | 'accepted' | 'revoked' | 'expired'

export interface UserProfile {
  id: string
  display_name: string
  email: string
  avatar_url: string | null
  bio: string | null
  created_at: string
  updated_at: string
}

export interface Family {
  id: string
  name: string
  tagline: string
  created_by: string
  created_at: string
  updated_at: string
}

export interface FamilyMemberRow {
  id: string
  family_id: string
  user_id: string
  role: FamilyRole
  status: MemberStatus
  joined_at: string
  updated_at: string
}

export interface FamilyInvitationRow {
  id: string
  family_id: string
  invited_email: string
  role: FamilyRole
  invited_by: string
  status: InvitationStatus
  expires_at: string
  accepted_by: string | null
  accepted_at: string | null
  created_at: string
}

export interface CreatedInvitation {
  invitation_id: string
  invited_email: string
  role: FamilyRole
  expires_at: string
  token: string
}

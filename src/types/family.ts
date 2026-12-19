import type { Currency } from '../lib/regional'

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
  currency: Currency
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

export type Visibility = 'SHARED' | 'PRIVATE' | 'SELECTED_MEMBERS'

export interface FamilyAlbum {
  id: string
  family_id: string
  created_by: string
  title: string
  description: string
  cover_date: string | null
  visibility: Visibility
  visible_to_user_ids: string[]
  created_at: string
}

export interface FamilyMemory {
  id: string
  family_id: string
  created_by: string
  album_id: string | null
  title: string
  category:
    | 'Milestone'
    | 'Family Story'
    | 'Adventure'
    | 'Celebration'
    | 'Tradition'
  event_date: string
  location: string
  story: string
  visibility: Visibility
  visible_to_user_ids: string[]
  created_at: string
}

export interface FamilyDocument {
  id: string
  family_id: string
  created_by: string
  title: string
  category:
    | 'Identity'
    | 'Insurance'
    | 'Financial'
    | 'Medical'
    | 'Home'
    | 'Memory Photo'
    | 'Other'
  doc_date: string | null
  file_name: string
  mime_type: string
  file_size_bytes: number
  has_attachment: boolean
  s3_state: 'pending' | 'ready' | 'deleting' | null
  storage_key: string
  notes: string
  visibility: Visibility
  visible_to_user_ids: string[]
  created_at: string
}

export interface FamilyNotification {
  id: string
  family_id: string
  recipient_user_id: string
  created_by: string
  title: string
  body: string
  category: 'Update' | 'Renewal' | 'Milestone' | 'Event' | 'Invite'
  is_read: boolean
  created_at: string
}

export interface FamilyExpense {
  id: string
  family_id: string
  created_by: string
  title: string
  category:
    | 'Groceries'
    | 'Housing'
    | 'Utilities'
    | 'Healthcare'
    | 'Travel'
    | 'Education'
    | 'Other'
  amount_cents: number
  currency: string
  paid_by_name: string
  expense_date: string
  visibility: Visibility
  notes: string
  created_at: string
}

export interface InsurancePolicy {
  id: string
  family_id: string
  created_by: string
  policy_name: string
  insurer: string
  policy_type: 'term_life' | 'health' | 'vehicle' | 'home' | 'other'
  policy_number_masked: string
  policyholder_name: string
  covered_members: string
  nominee_name: string
  sum_insured_cents: number
  annual_premium_cents: number
  renewal_date: string | null
  status: 'active' | 'pending_renewal' | 'expired'
  visibility: Visibility
  notes: string
  created_at: string
}

export interface FamilyEvent {
  id: string
  family_id: string
  created_by: string
  title: string
  category:
    | 'Birthday'
    | 'Anniversary'
    | 'Appointment'
    | 'Holiday'
    | 'Family Event'
  event_date: string
  event_time: string
  location: string
  notes: string
  visibility: Visibility
  created_at: string
}

export interface FamilyTask {
  id: string
  family_id: string
  created_by: string
  title: string
  list_type: 'task' | 'grocery'
  assignee_name: string
  due_date: string | null
  is_completed: boolean
  created_at: string
}

export interface FamilyNote {
  id: string
  family_id: string
  created_by: string
  title: string
  body: string
  visibility: Visibility
  created_at: string
}

import type {
  FamilyMemberRow,
  UserProfile,
} from '../../types/family'
import type { Visibility } from '../../types/finance'
import { VISIBILITY_LABELS } from '../../lib/finance'
import { memberLabel } from './panelTypes'

interface VisibilityFieldsProps {
  visibility: Visibility
  onVisibilityChange: (value: Visibility) => void
  visibleTo: string[]
  onVisibleToChange: (value: string[]) => void
  members: FamilyMemberRow[]
  memberProfiles: Record<string, UserProfile>
  currentUserId: string
}

export function VisibilityFields({
  visibility,
  onVisibilityChange,
  visibleTo,
  onVisibleToChange,
  members,
  memberProfiles,
  currentUserId,
}: VisibilityFieldsProps) {
  const otherMembers = members.filter(
    (member) => member.user_id !== currentUserId,
  )

  function toggleMember(userId: string) {
    if (visibleTo.includes(userId)) {
      onVisibleToChange(visibleTo.filter((id) => id !== userId))
    } else {
      onVisibleToChange([...visibleTo, userId])
    }
  }

  return (
    <div className="space-y-2">
      <div>
        <label className="block text-xs font-medium text-stone-700">
          Visibility
        </label>
        <select
          value={visibility}
          onChange={(e) => onVisibilityChange(e.target.value as Visibility)}
          className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
        >
          {(Object.keys(VISIBILITY_LABELS) as Visibility[]).map((value) => (
            <option key={value} value={value}>
              {VISIBILITY_LABELS[value]}
            </option>
          ))}
        </select>
      </div>

      {visibility === 'SELECTED_MEMBERS' && (
        <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
          <p className="text-xs font-medium text-stone-700">
            Choose who can see this
          </p>
          {otherMembers.length === 0 ? (
            <p className="mt-1 text-xs text-stone-500">
              Invite another family member to share with selected people.
            </p>
          ) : (
            <div className="mt-2 space-y-1.5">
              {otherMembers.map((member) => (
                <label
                  key={member.id}
                  className="flex items-center gap-2 text-xs text-stone-700"
                >
                  <input
                    type="checkbox"
                    checked={visibleTo.includes(member.user_id)}
                    onChange={() => toggleMember(member.user_id)}
                    className="rounded border-stone-300"
                  />
                  {memberLabel(member.user_id, memberProfiles)}
                </label>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export type MemberFormValue = {
  fullName: string
  section: string
  rollNumber: string
}

export type PresentationFormValue = {
  pathname: string
  filename: string
  sizeBytes: number
}

export type RegistrationFormState = {
  teamName: string
  themeName: string
  teamSize: number
  leader: { fullName: string; section: string; mobile: string }
  members: MemberFormValue[]
  presentation: PresentationFormValue | null
}

function emptyMember(): MemberFormValue {
  return { fullName: '', section: '', rollNumber: '' }
}

export function createInitialFormState(teamSizeMin: number): RegistrationFormState {
  return {
    teamName: '',
    themeName: '',
    teamSize: teamSizeMin,
    leader: { fullName: '', section: '', mobile: '' },
    members: Array.from({ length: teamSizeMin - 1 }, emptyMember),
    presentation: null,
  }
}

export function resizeMembers(members: MemberFormValue[], teamSize: number) {
  return Array.from({ length: teamSize - 1 }, (_, index) => members[index] ?? emptyMember())
}

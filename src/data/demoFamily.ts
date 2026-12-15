export interface DemoMilestone {
  id: string
  date: string
  title: string
  category: string
  story: string
  author: string
  location: string
}

export const DEMO_FAMILY = {
  name: 'The Rivera-Chen Family',
  tagline: 'Capturing every chapter, from our first apartment to weekend hikes.',
  members: [
    { name: 'Elena Rivera', role: 'family_admin' as const, initials: 'ER' },
    { name: 'Marcus Chen', role: 'adult_member' as const, initials: 'MC' },
    { name: 'Nora Rivera', role: 'viewer' as const, initials: 'NR' },
  ],
  milestones: [
    {
      id: 'm1',
      date: 'October 14, 2024',
      title: 'Keys to Our First Home',
      category: 'Milestone',
      story:
        'After months of weekend open houses, we finally unlocked the front door with two mugs of coffee and a folding table.',
      author: 'Elena Rivera',
      location: 'Portland, OR',
    },
    {
      id: 'm2',
      date: 'May 22, 2025',
      title: 'Grandma’s Sunday Recipe Book',
      category: 'Family Story',
      story:
        'Digitized twelve handwritten recipe cards so every future Sunday dinner keeps the same traditions alive.',
      author: 'Marcus Chen',
      location: 'Kitchen Table',
    },
    {
      id: 'm3',
      date: 'August 9, 2026',
      title: 'Cascade Loop Road Trip',
      category: 'Adventure',
      story:
        'Three days offline around Mount Hood, wildflower trails, and our favorite roadside berry pie stop.',
      author: 'Elena Rivera',
      location: 'Mount Hood, OR',
    },
  ] satisfies DemoMilestone[],
  upcoming: [
    { label: 'Anniversary Dinner Reservation', when: 'This Saturday · 7:00 PM' },
    { label: 'Health Insurance Policy Renewal Review', when: 'In 18 days (Phase 3)' },
  ],
}

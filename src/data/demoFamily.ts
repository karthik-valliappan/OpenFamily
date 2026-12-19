export interface DemoAlbum {
  id: string
  title: string
  description: string
  year: string
}

export interface DemoMilestone {
  id: string
  albumId: string | null
  date: string
  title: string
  category: 'Milestone' | 'Family Story' | 'Adventure' | 'Celebration' | 'Tradition'
  story: string
  author: string
  location: string
  visibility: 'SHARED' | 'PRIVATE'
  likes: number
  emoji: string
}

export interface DemoExpense {
  id: string
  title: string
  category: 'Groceries' | 'Housing' | 'Utilities' | 'Dining' | 'Travel' | 'Health'
  amount: number
  paidBy: string
  date: string
  visibility: 'SHARED' | 'PRIVATE'
}

export interface DemoBudget {
  category: DemoExpense['category']
  limit: number
}

export interface DemoGoal {
  id: string
  title: string
  current: number
  target: number
  targetDate: string
}

export interface DemoPolicy {
  id: string
  name: string
  insurer: string
  type: 'Term Life' | 'Family Floater Health' | 'Home'
  coverKind: 'life' | 'health' | 'property'
  sumInsured: number
  annualPremium: number
  renewalDate: string
  daysUntilRenewal: number
  visibility: 'SHARED' | 'PRIVATE' | 'SELECTED_MEMBERS'
  coveredMembers: string
}

export interface DemoEvent {
  id: string
  title: string
  category: 'Anniversary' | 'Birthday' | 'Family Event' | 'Appointment' | 'Holiday'
  date: string
  time: string
  visibility: 'SHARED' | 'PRIVATE'
}

export interface DemoTask {
  id: string
  title: string
  listType: 'task' | 'grocery'
  completed: boolean
  assignee: string
}

export interface DemoNote {
  id: string
  title: string
  body: string
  author: string
  date: string
  visibility: 'SHARED' | 'PRIVATE'
}

export interface DemoDocument {
  id: string
  title: string
  category: 'Identity' | 'Insurance' | 'Financial' | 'Home' | 'Memory Photo'
  fileName: string
  docDate: string
  visibility: 'SHARED' | 'PRIVATE'
  notes: string
}

export const DEMO_FAMILY = {
  name: 'The Rivera-Chen Family',
  tagline: 'Capturing every chapter, from our first apartment to weekend hikes.',
  members: [
    { name: 'Elena Rivera', role: 'family_admin' as const, initials: 'ER', color: 'bg-amber-100 text-amber-900' },
    { name: 'Marcus Chen', role: 'adult_member' as const, initials: 'MC', color: 'bg-emerald-100 text-emerald-900' },
    { name: 'Nora Rivera', role: 'viewer' as const, initials: 'NR', color: 'bg-sky-100 text-sky-900' },
  ],
  albums: [
    { id: 'alb-home', title: 'Our First Home', description: 'Turning keys into memories.', year: '2024' },
    { id: 'alb-traditions', title: 'Sunday Traditions', description: 'Recipes, dinners, and family stories.', year: '2025' },
    { id: 'alb-pacific', title: 'Pacific Northwest Trips', description: 'Trails, coastal drives, and pie stops.', year: '2026' },
  ] satisfies DemoAlbum[],
  milestones: [
    {
      id: 'm1',
      albumId: 'alb-home',
      date: '2024-10-14',
      title: 'Keys to Our First Home',
      category: 'Milestone',
      story:
        'After months of weekend open houses, we finally unlocked the front door with two mugs of coffee, a folding table, and a playlist echoing off empty wooden floors.',
      author: 'Elena Rivera',
      location: 'Portland, OR',
      visibility: 'SHARED',
      likes: 12,
      emoji: '🔑',
    },
    {
      id: 'm2',
      albumId: 'alb-traditions',
      date: '2025-05-22',
      title: 'Grandma’s Sunday Recipe Book',
      category: 'Family Story',
      story:
        'Digitized twelve handwritten recipe cards—complete with spice notes in the margins—so every future Sunday dinner keeps the same traditions alive.',
      author: 'Marcus Chen',
      location: 'Kitchen Table',
      visibility: 'SHARED',
      likes: 9,
      emoji: '📖',
    },
    {
      id: 'm3',
      albumId: 'alb-home',
      date: '2025-11-28',
      title: 'First Thanksgiving Around the Long Table',
      category: 'Celebration',
      story:
        'Hosted fourteen family members for the very first time. Nora brought her famous apple galette and everyone wrote one gratitude note for the keepsake jar.',
      author: 'Nora Rivera',
      location: 'Home Dining Room',
      visibility: 'SHARED',
      likes: 15,
      emoji: '🍂',
    },
    {
      id: 'm4',
      albumId: 'alb-pacific',
      date: '2026-08-09',
      title: 'Cascade Loop Road Trip',
      category: 'Adventure',
      story:
        'Three days offline around Mount Hood, wildflower meadows at sunrise, and our favorite roadside berry pie stop before heading back to the city.',
      author: 'Elena Rivera',
      location: 'Mount Hood, OR',
      visibility: 'SHARED',
      likes: 11,
      emoji: '🏔️',
    },
    {
      id: 'm5',
      albumId: 'alb-traditions',
      date: '2026-10-03',
      title: 'Autumn Garden Planting Day',
      category: 'Tradition',
      story:
        'Planted garlic, rosemary, and tulip bulbs in the backyard beds so spring starts with a surprise we built together.',
      author: 'Marcus Chen',
      location: 'Backyard Garden',
      visibility: 'SHARED',
      likes: 7,
      emoji: '🌱',
    },
  ] satisfies DemoMilestone[],
  expenses: [
    { id: 'e1', title: 'Monthly Mortgage', category: 'Housing', amount: 2150, paidBy: 'Elena Rivera', date: '2026-12-01', visibility: 'SHARED' },
    { id: 'e2', title: 'Farmers Market & Pantry Run', category: 'Groceries', amount: 218, paidBy: 'Marcus Chen', date: '2026-12-06', visibility: 'SHARED' },
    { id: 'e3', title: 'Electric, Water & Fiber', category: 'Utilities', amount: 245, paidBy: 'Elena Rivera', date: '2026-12-08', visibility: 'SHARED' },
    { id: 'e4', title: 'Trader Joe’s Weekly Haul', category: 'Groceries', amount: 164, paidBy: 'Elena Rivera', date: '2026-12-13', visibility: 'SHARED' },
    { id: 'e5', title: 'Family Ramen Night', category: 'Dining', amount: 96, paidBy: 'Marcus Chen', date: '2026-12-14', visibility: 'SHARED' },
    { id: 'e6', title: 'Dental Checkup Copay', category: 'Health', amount: 85, paidBy: 'Elena Rivera', date: '2026-12-16', visibility: 'PRIVATE' },
  ] satisfies DemoExpense[],
  budgets: [
    { category: 'Groceries', limit: 600 },
    { category: 'Utilities', limit: 300 },
    { category: 'Dining', limit: 250 },
    { category: 'Health', limit: 200 },
  ] satisfies DemoBudget[],
  goals: [
    { id: 'g1', title: 'Emergency Reserve (6 months)', current: 14500, target: 20000, targetDate: 'Jun 2027' },
    { id: 'g2', title: 'Japan Family Trip', current: 3800, target: 6500, targetDate: 'Oct 2027' },
    { id: 'g3', title: 'Kitchen Pantry Upgrade', current: 1900, target: 2500, targetDate: 'Mar 2027' },
  ] satisfies DemoGoal[],
  policies: [
    {
      id: 'p1',
      name: 'Family Term Life Shield',
      insurer: 'Pacific Mutual',
      type: 'Term Life',
      coverKind: 'life',
      sumInsured: 750000,
      annualPremium: 640,
      renewalDate: '2027-02-14',
      daysUntilRenewal: 57,
      visibility: 'SELECTED_MEMBERS',
      coveredMembers: 'Elena Rivera',
    },
    {
      id: 'p2',
      name: 'Cascade Family Floater Health',
      insurer: 'Evergreen Health',
      type: 'Family Floater Health',
      coverKind: 'health',
      sumInsured: 250000,
      annualPremium: 4200,
      renewalDate: '2027-01-06',
      daysUntilRenewal: 18,
      visibility: 'SHARED',
      coveredMembers: 'Elena, Marcus, Nora',
    },
    {
      id: 'p3',
      name: 'Homeowners Protection Plan',
      insurer: 'NorthStar Home',
      type: 'Home',
      coverKind: 'property',
      sumInsured: 480000,
      annualPremium: 1380,
      renewalDate: '2027-10-14',
      daysUntilRenewal: 299,
      visibility: 'SHARED',
      coveredMembers: 'Portland Residence',
    },
  ] satisfies DemoPolicy[],
  events: [
    { id: 'ev1', title: 'Anniversary Dinner Reservation', category: 'Anniversary', date: '2026-12-26', time: '7:00 PM', visibility: 'SHARED' },
    { id: 'ev2', title: 'Health Insurance Renewal Review', category: 'Appointment', date: '2027-01-06', time: '10:00 AM', visibility: 'SHARED' },
    { id: 'ev3', title: 'Nora’s Birthday Brunch', category: 'Birthday', date: '2027-01-19', time: '11:30 AM', visibility: 'SHARED' },
    { id: 'ev4', title: 'Surprise Gift Pickup', category: 'Family Event', date: '2026-12-23', time: '5:30 PM', visibility: 'PRIVATE' },
  ] satisfies DemoEvent[],
  tasks: [
    { id: 't1', title: 'Order holiday family photo prints', listType: 'task', completed: false, assignee: 'Elena Rivera' },
    { id: 't2', title: 'Renew homeowners smoke detector batteries', listType: 'task', completed: true, assignee: 'Marcus Chen' },
    { id: 't3', title: 'Organic Honeycrisp apples & cinnamon', listType: 'grocery', completed: false, assignee: 'Marcus Chen' },
    { id: 't4', title: 'Oat milk, sourdough loaf, & local eggs', listType: 'grocery', completed: false, assignee: 'Elena Rivera' },
    { id: 't5', title: 'Fresh rosemary & garlic bulbs', listType: 'grocery', completed: true, assignee: 'Elena Rivera' },
  ] satisfies DemoTask[],
  notes: [
    {
      id: 'n1',
      title: 'Sunday Dinner Menu Idea',
      body: 'Let’s make Grandma’s braised mushrooms over polenta and test the pear crisp recipe before New Year’s.',
      author: 'Marcus Chen',
      date: 'Dec 17',
      visibility: 'SHARED',
    },
    {
      id: 'n2',
      title: 'Emergency Contact Binder Updated',
      body: 'Added the new pediatrician phone number and uploaded the latest policy card reference into Our Vault.',
      author: 'Elena Rivera',
      date: 'Dec 12',
      visibility: 'SHARED',
    },
  ] satisfies DemoNote[],
  documents: [
    {
      id: 'd1',
      title: 'Family Floater Health Card 2026',
      category: 'Insurance',
      fileName: 'evergreen-health-2026.pdf',
      docDate: '2026-01-06',
      visibility: 'SHARED',
      notes: 'Hospital network ID & cashless pre-auth helpline inside.',
    },
    {
      id: 'd2',
      title: 'Term Life Policy Schedule',
      category: 'Insurance',
      fileName: 'pacific-mutual-term-life.pdf',
      docDate: '2025-02-14',
      visibility: 'PRIVATE',
      notes: 'Nominee details & renewal reminders stored privately.',
    },
    {
      id: 'd3',
      title: 'Portland House Closing Packet',
      category: 'Home',
      fileName: 'house-deed-2024.pdf',
      docDate: '2024-10-14',
      visibility: 'SHARED',
      notes: 'Inspection report, deed reference, and appliance warranties.',
    },
    {
      id: 'd4',
      title: 'Grandma’s Recipe Scans',
      category: 'Memory Photo',
      fileName: 'sunday-recipes-bundle.zip',
      docDate: '2025-05-22',
      visibility: 'SHARED',
      notes: 'High-resolution scans of 12 handwritten recipe cards.',
    },
  ] satisfies DemoDocument[],
}

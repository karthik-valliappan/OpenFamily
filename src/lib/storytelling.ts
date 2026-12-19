import type { Language } from './regional'

export type WritingTask = 'memory' | 'letter' | 'yearbook' | 'translate' | 'reflect'
export interface StorySource {
  id: string
  title: string
  date: string
  story: string
  visibility: string
}

export function selectedStories(entries: StorySource[], selected: string[]) {
  return entries.filter(entry => entry.visibility === 'SHARED' && selected.includes(entry.id))
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(entry => `${entry.date} · ${entry.title}\n${entry.story}`)
    .join('\n\n')
}

// Offline writing frames never claim to translate the writer's own words.
const frames = {
  en: {
    memory: ['One moment I want to remember:', 'What stays with me most is ...'],
    letter: ['Dear future us,', 'When we read this again, I hope ...'],
    yearbook: ['A year in our own words', 'Looking back, what connects these moments is ...'],
    reflect: ['What small detail would a photograph have missed?', 'Whose words do you still remember?', 'What would you tell someone who was not there?'],
  },
  ta: {
    memory: ['என் நினைவில் நிற்கும் ஒரு தருணம்:', 'என் மனதில் ஆழமாகப் பதிந்தது ...'],
    letter: ['எதிர்காலத்தில் இருக்கும் நமக்கு,', 'மீண்டும் இதைப் படிக்கும்போது என் ஆசை ...'],
    yearbook: ['நம் வார்த்தைகளில் ஒரு ஆண்டு', 'இந்தத் தருணங்களை இணைப்பது ...'],
    reflect: ['புகைப்படத்தில் தெரியாத சிறிய விஷயம் என்ன?', 'யாருடைய வார்த்தைகள் இன்னும் நினைவில் உள்ளன?', 'அங்கு இல்லாத ஒருவருக்கு என்ன சொல்வீர்கள்?'],
  },
  hi: {
    memory: ['एक पल जिसे मैं सँजोना चाहता हूँ:', 'मेरे मन में सबसे गहरी छाप छोड़ी ...'],
    letter: ['भविष्य के हमारे नाम,', 'जब हम इसे दोबारा पढ़ें, तो मेरी आशा है ...'],
    yearbook: ['हमारे शब्दों में एक साल', 'इन पलों को जो जोड़ता है, वह है ...'],
    reflect: ['कौन सी छोटी बात तस्वीर में नहीं दिखती?', 'किसके शब्द आज भी याद हैं?', 'जो वहाँ नहीं था उसे आप क्या बताएँगे?'],
  },
}

export function localDraft(task: Exclude<WritingTask, 'translate'>, language: Language, source: string) {
  const lines = frames[language][task]
  if (task === 'reflect') return lines.join('\n\n')
  return [lines[0], source.trim(), lines[1]].filter(Boolean).join('\n\n')
}

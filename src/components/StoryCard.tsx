import { useEffect, useRef, useState } from 'react'
import { Download, Image, X } from 'lucide-react'
import { useRegion } from './Region'

interface Memory {
  title: string
  story: string
  date: string
}

const palettes = {
  Orchard: ['#fff8e9', '#213e34', '#f6ca84', '#d57542', '#91a88a', '#53775e'],
  Dusk: ['#f9f0e8', '#222841', '#ed9b88', '#fff1c4', '#a36f7d', '#584c69'],
  Coast: ['#f4f7ed', '#113c45', '#a8d8db', '#fff5b9', '#79aaa3', '#337582'],
}

function drawCard(canvas: HTMLCanvasElement, memory: Memory, theme: keyof typeof palettes, signature: string) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return false
  const [paper, ink, sky, sun, far, near] = palettes[theme]
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 1200, 1500)
  ctx.strokeStyle = ink
  ctx.lineWidth = 2
  ctx.strokeRect(42, 42, 1116, 1416)
  ctx.fillStyle = sky
  ctx.fillRect(80, 80, 1040, 470)
  ctx.fillStyle = sun
  ctx.beginPath()
  ctx.arc(790, 272, 123, 0, Math.PI * 2)
  ctx.fill()
  function shape(color: string, path: string) {
    if (!ctx) return
    ctx.fillStyle = color
    ctx.fill(new Path2D(path))
  }
  shape(far, 'M80 370 Q270 160 530 343 T1120 254 V550 H80Z')
  shape(near, 'M80 300 Q305 476 604 380 T1120 394 V550 H80Z')
  shape(ink, 'M80 482 Q305 335 685 458 T1120 418 V550 H80Z')
  shape(paper, 'M298 422 V348 L367 294 L436 348 V422Z')
  shape(ink, 'M278 351 L367 276 L456 351 H430 L367 299 L304 351Z M348 425 V370 H386 V425Z')
  for (const [x, y, h] of [[193, 451, 186], [254, 435, 126], [505, 435, 121], [980, 494, 207], [1040, 470, 133]]) {
    shape(ink, `M${x} ${y-h} L${x-44} ${y} H${x+44}Z`)
  }
  ctx.fillStyle = ink
  ctx.textAlign = 'center'
  ctx.font = 'bold 25px sans-serif'
  ctx.fillText(memory.date.toUpperCase(), 600, 644, 960)

  function lines(text: string, font: string) {
    if (!ctx) return []
    ctx.font = font
    const result: string[] = []
    let line = ''
    for (const word of text.trim().split(/\s+/)) {
      const next = line ? `${line} ${word}` : word
      if (line && ctx.measureText(next).width > 952) {
        result.push(line)
        line = word
      } else line = next
    }
    result.push(line)
    return result
  }
  const heading = lines(memory.title, 'bold 65px Georgia, serif')
  if (heading.length > 2) return false
  heading.forEach((line, i) => ctx.fillText(line, 600, 755 + i * 76, 952))
  const body = lines(memory.story, '42px Georgia, serif')
  if (body.length > 7) return false
  body.forEach((line, i) => ctx.fillText(line, 600, 865 + (heading.length - 1) * 76 + i * 54, 952))
  ctx.fillRect(555, 1320, 90, 3)
  ctx.font = 'italic 38px Georgia, serif'
  ctx.fillText(signature, 600, 1390, 950)
  return true
}

export function StoryCard(memory: Memory) {
  const { t } = useRegion()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="no-print mt-3 inline-flex items-center gap-2 rounded-full bg-amber-100 px-3 py-2 text-xs font-semibold text-amber-950 hover:bg-amber-200">
        <Image size={15} /> {t('Make a story card')}
      </button>
      {open && <CardEditor {...memory} onClose={() => setOpen(false)} />}
    </>
  )
}

function CardEditor({ title, story, date, onClose }: Memory & { onClose: () => void }) {
  const { t, formatDate } = useRegion()
  const dialog = useRef<HTMLDialogElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const [theme, setTheme] = useState<keyof typeof palettes>('Orchard')
  const [heading, setHeading] = useState(title)
  const [caption, setCaption] = useState(story)
  const [signature, setSignature] = useState<string>(t('Our family'))
  const [fits, setFits] = useState(false)

  useEffect(() => { dialog.current?.showModal() }, [])
  useEffect(() => {
    if (canvas.current) {
      const byline = `${t('Our Journey')}     /     ${formatDate(date)}`
      setFits(drawCard(canvas.current, { title: heading, story: caption, date: byline }, theme, signature.trim() || t('Our family')))
    }
  }, [theme, heading, caption, date, signature, t, formatDate])

  function download() {
    if (!canvas.current || !fits) return
    const link = document.createElement('a')
    link.download = `our-journey-${date}.png`
    link.href = canvas.current.toDataURL('image/png')
    link.click()
  }

  const field = 'mt-1 block w-full rounded-xl border border-stone-300 bg-white p-2.5 text-sm font-normal'
  return (
    <dialog ref={dialog} onClose={onClose} aria-label="Story card studio" className="m-auto max-h-[92dvh] w-[94vw] max-w-3xl rounded-3xl bg-stone-50 p-5 text-stone-900 shadow-xl backdrop:bg-stone-950/70">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-2xl font-semibold">{t('Story card studio')}</h2>
        <button type="button" aria-label="Close studio" onClick={() => dialog.current?.close()} className="p-2"><X size={19} /></button>
      </div>
      <div className="grid items-center gap-5 sm:grid-cols-2">
        <canvas ref={canvas} width={1200} height={1500} aria-label="Story card preview" className="mx-auto w-full max-w-60 shadow-lg sm:max-w-none" />
        <div className="space-y-3 text-xs font-semibold">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(palettes) as Array<keyof typeof palettes>).map(name => (
              <button type="button" key={name} aria-pressed={name === theme} onClick={() => setTheme(name)} className="flex items-center gap-1.5 rounded-full border border-stone-300 px-3 py-2 aria-pressed:ring-2 aria-pressed:ring-stone-800">
                <span className="size-3 rounded-full" style={{ backgroundColor: palettes[name][5] }} />{name}
              </button>
            ))}
          </div>
          <label className="block">{t('Title')}<input className={field} value={heading} onChange={e => setHeading(e.target.value)} /></label>
          <label className="block">{t('Story excerpt')}<textarea className={field} rows={4} value={caption} onChange={e => setCaption(e.target.value)} /></label>
          <label className="block">{t('Signed by')}<input className={field} value={signature} maxLength={48} onChange={e => setSignature(e.target.value)} /></label>
          {!fits && <p role="alert" className="text-red-800">{t('Shorten the title or excerpt to fit the card.')}</p>}
          <p className="font-normal text-stone-600">{t('Made on this device. Your original memory stays unchanged. Nothing is posted.')}</p>
          <button type="button" disabled={!fits || !heading.trim() || !caption.trim()} onClick={download} className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 p-3 text-sm text-white disabled:opacity-50">
            <Download size={16} /> {t('Download PNG')}
          </button>
        </div>
      </div>
    </dialog>
  )
}

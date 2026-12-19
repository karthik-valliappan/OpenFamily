import formats from './vaultFormats.json' with { type: 'json' }

function identify(bytes: Uint8Array) {
  const format = formats.find(f => f.header.every((byte, i) => bytes[i] === byte))
  if (!format) throw new Error('Choose a PDF, PNG or JPEG file.')
  return format
}

export async function inspectAttachment(file: File, maxBytes: number) {
  if (!file.size || file.size > maxBytes) {
    throw new Error(`Choose a non-empty file up to ${maxBytes / 1048576} MiB.`)
  }
  const { mime } = identify(new Uint8Array(await file.slice(0, 8).arrayBuffer()))
  if (file.type && mime !== file.type) throw new Error('The file contents do not match its type.')
  return { file_name: file.name, mime_type: mime, file_size_bytes: file.size }
}

export async function encodeAttachment(file: File) {
  const metadata = await inspectAttachment(file, 2 * 1024 * 1024)
  const bytes = new Uint8Array(await file.arrayBuffer())
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  }
  return { ...metadata, file_base64: btoa(binary) }
}

export function downloadAttachment(encoded: string | ArrayBuffer, filename: string) {
  const bytes = typeof encoded === 'string' ? Uint8Array.from(atob(encoded), c => c.charCodeAt(0)) : new Uint8Array(encoded)
  const { mime, extension } = identify(bytes)
  const url = URL.createObjectURL(new Blob([bytes], { type: mime }))
  const link = document.createElement('a')
  link.href = url
  const stem = filename.replace(/\.[^.]*$/, '').replace(/[\\/:*?"<>|]/g, '_')
  link.download = `${stem || 'document'}.${extension}`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 30000)
}

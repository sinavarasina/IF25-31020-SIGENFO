export type ShareOutcome =
  'shared' | 'copied-image' | 'copied-text' | 'downloaded' | 'cancelled'

export type ShareMeta = {
  fileName: string
  title: string
  text: string
  summary: string
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
}

export async function copySharePayload(
  blob: Blob,
  summary: string,
): Promise<'copied-image' | 'copied-text' | null> {
  if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
    try {
      await navigator.clipboard.write([
        new ClipboardItem({ 'image/png': blob }),
      ])
      return 'copied-image'
    } catch {
      // Fallback ke teks bila izin clipboard gambar tidak tersedia.
    }
  }
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(summary)
      return 'copied-text'
    } catch {
      return null
    }
  }
  return null
}

/**
 * Coba lembar berbagi sistem (native OS Share Sheet). Bila tidak didukung,
 * salin gambar ke clipboard atau unduh berkas PNG secara otomatis.
 */
export async function shareImage(
  blob: Blob,
  meta: ShareMeta,
): Promise<ShareOutcome> {
  const file = new File([blob], meta.fileName, { type: 'image/png' })
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean
    share?: (data: ShareData) => Promise<void>
  }

  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: meta.title, text: meta.text })
      return 'shared'
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') return 'cancelled'
    }
  }

  downloadBlob(blob, meta.fileName)
  return 'downloaded'
}

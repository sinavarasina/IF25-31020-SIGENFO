export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled'

export type ShareMeta = {
  fileName: string
  title: string
  text: string
}

/**
 * Coba lembar berbagi sistem (di ponsel muncul Instagram -> Story). Kalau
 * browser tidak mendukung berbagi berkas, gambar diunduh sebagai gantinya.
 * Instagram tidak punya API web untuk memposting Story langsung.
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

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = meta.fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'downloaded'
}

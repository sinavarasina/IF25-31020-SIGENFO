export type ShareOutcome = 'shared' | 'downloaded' | 'cancelled'

const FILE_NAME = 'sigenfo-hasil.png'

/**
 * Coba lembar berbagi sistem (di ponsel muncul Instagram -> Story). Kalau
 * browser tidak mendukung berbagi berkas, gambar diunduh sebagai gantinya.
 * Instagram tidak punya API web untuk memposting Story langsung.
 */
export async function shareImage(
  blob: Blob,
  text: string,
): Promise<ShareOutcome> {
  const file = new File([blob], FILE_NAME, { type: 'image/png' })
  const nav = navigator as Navigator & {
    canShare?: (data?: ShareData) => boolean
    share?: (data: ShareData) => Promise<void>
  }

  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file], title: 'SIGENFO Connect 4', text })
      return 'shared'
    } catch (error) {
      if ((error as Error)?.name === 'AbortError') return 'cancelled'
    }
  }

  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = FILE_NAME
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  return 'downloaded'
}

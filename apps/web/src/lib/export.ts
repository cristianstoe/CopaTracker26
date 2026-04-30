export function formatMissingList(albumName: string, stickers: Array<{ code: string }>): string {
  if (stickers.length === 0) {
    return `Faltam no álbum ${albumName}:\n(nenhuma)`
  }
  const codes = stickers.map(s => s.code).join(', ')
  return `Faltam no álbum ${albumName}:\n${codes}`
}

export function formatDuplicateList(stickers: Array<{ code: string; title: string; quantity: number }>): string {
  if (stickers.length === 0) {
    return 'Repetidas para troca:\n(nenhuma)'
  }
  const lines = stickers.map(s => {
    const dupCount = s.quantity - 1
    return `${s.code} x${dupCount} - ${s.title}`
  })
  return `Repetidas para troca:\n${lines.join('\n')}`
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
    // Fallback
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.left = '-9999px'
    document.body.appendChild(textarea)
    textarea.select()
    const success = document.execCommand('copy')
    document.body.removeChild(textarea)
    return success
  } catch {
    return false
  }
}

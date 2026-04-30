/**
 * Discreto haptic feedback usando Web Vibration API.
 * Silenciosamente falha em dispositivos/desktop sem suporte.
 */
export function haptic(type: 'light' | 'medium' | 'heavy' | 'success' = 'light') {
  if (!navigator.vibrate) return
  switch (type) {
    case 'light':
      navigator.vibrate(8)
      break
    case 'medium':
      navigator.vibrate(15)
      break
    case 'heavy':
      navigator.vibrate([20, 30, 20])
      break
    case 'success':
      navigator.vibrate([10, 50, 10])
      break
  }
}

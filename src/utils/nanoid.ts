/**
 * Lightweight nano-ID generator (no external dep needed for short IDs).
 * Generates a random alphanumeric string of the given length.
 */
export function nanoid(length = 8): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  const randomValues = crypto.getRandomValues(new Uint8Array(length))
  for (let i = 0; i < length; i++) {
    result += chars[randomValues[i] % chars.length]
  }
  return result
}

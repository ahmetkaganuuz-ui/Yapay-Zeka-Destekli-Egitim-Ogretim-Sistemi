/**
 * Yanıt gövdesi boş veya JSON değilse (ör. 500 hatası) çökmek yerine null döner.
 * Böylece kullanıcıya ham "Unexpected end of JSON input" hatası gösterilmez.
 */
export async function readJson<T>(response: Response): Promise<T | null> {
  try {
    const text = await response.text();
    if (!text.trim()) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

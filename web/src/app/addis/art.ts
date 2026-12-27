declare const ADDIS_ART: Record<string, string>

export function portrait(id: string) {
  return typeof ADDIS_ART === 'undefined'
    ? import.meta.env.BASE_URL + 'addis/' + id + '.webp'
    : ADDIS_ART[id]
}

// Optional mood after a meal: 1 (low) to 5 (great); empty = indifferent.
export const MOODS = [
  { value: 1, face: '😞', label: 'Molto giù' },
  { value: 2, face: '🙁', label: 'Giù' },
  { value: 3, face: '😐', label: 'Così così' },
  { value: 4, face: '🙂', label: 'Bene' },
  { value: 5, face: '😄', label: 'Benissimo' },
] as const

export function moodFace(mood: number | null | undefined): string | null {
  return MOODS.find((m) => m.value === mood)?.face ?? null
}

const colors = [
  'from-indigo-600 to-violet-600',
  'from-rose-700 to-pink-600',
  'from-teal-700 to-emerald-700',
  'from-amber-700 to-orange-700',
  'from-sky-700 to-indigo-600',
  'from-fuchsia-700 to-purple-600',
]

export function Avatar({ name, large = false }: { name: string; large?: boolean }) {
  const initials = name
    .split(' ')
    .map((word) => word[0])
    .slice(0, 2)
    .join('')
  const seed = [...name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0)

  return (
    <span
      aria-hidden
      className={`flex shrink-0 items-center justify-center rounded-2xl bg-linear-to-br font-bold text-white shadow-md ${colors[seed % colors.length]} ${large ? 'size-20 text-2xl' : 'size-12'}`}
    >
      {initials}
    </span>
  )
}

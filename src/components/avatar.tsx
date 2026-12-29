const colors = [
  'bg-[#dcd9fb] text-[#312e81]',
  'bg-[#fcd9d4] text-[#7f1d1d]',
  'bg-[#cdf0ea] text-[#134e4a]',
  'bg-[#fbe5b6] text-[#713f12]',
  'bg-[#d6e8fb] text-[#1e3a6e]',
  'bg-[#f3d8ee] text-[#6b214f]',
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
      className={`flex shrink-0 items-center justify-center rounded-full font-bold ${colors[seed % colors.length]} ${large ? 'size-16 text-xl' : 'size-12'}`}
    >
      {initials}
    </span>
  )
}

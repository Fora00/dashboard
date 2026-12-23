// Accent bar on the left edge of the active entry (the route's area colour
// fading into the project's own, like the header line).
export function NavActiveBar() {
  return (
    <span
      aria-hidden="true"
      className="absolute inset-y-1.5 left-0 w-1 rounded-full"
      style={{
        backgroundImage: 'linear-gradient(180deg, var(--accent), var(--accent-2))',
      }}
    />
  )
}

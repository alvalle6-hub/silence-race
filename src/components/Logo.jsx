export default function Logo({ size = 'md' }) {
  const px = { sm: 14, md: 18, lg: 24 }[size] ?? 14

  return (
    <span style={{
      fontFamily: 'Inter, system-ui, sans-serif',
      fontWeight: 800,
      fontSize: px,
      color: '#0f172a',
      letterSpacing: '-0.5px',
      lineHeight: 1,
    }}>
      The Silence Race
    </span>
  )
}

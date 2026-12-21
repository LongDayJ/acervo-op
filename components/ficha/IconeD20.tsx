/** d20 visto de frente: hexágono, triângulo central e as arestas que ligam os dois. */
export default function IconeD20({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M12 2 21 7v10l-9 5-9-5V7z" />
      <path d="M12 7.5 17.2 16.2H6.8z" />
      <path d="M12 7.5V2M12 7.5 3 7M12 7.5 21 7M6.8 16.2 3 7M6.8 16.2 3 17M6.8 16.2 12 22M17.2 16.2 21 7M17.2 16.2 21 17M17.2 16.2 12 22" />
    </svg>
  )
}

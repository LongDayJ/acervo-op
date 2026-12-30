import { FaDiceD20 } from 'react-icons/fa6'

export default function IconeD20({ size = 20, className }: { size?: number; className?: string }) {
  return <FaDiceD20 size={size} className={className} aria-hidden="true" />
}

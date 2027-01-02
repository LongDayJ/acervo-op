import { FaDiceD20 } from '@/components/desenhos-comuns'

export default function IconeD20({ size = 20, className }: { size?: number; className?: string }) {
  return <FaDiceD20 size={size} className={className} aria-hidden="true" />
}

import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { buscarRetrato } from '@/lib/retrato'
import RetratoAoVivo from './RetratoAoVivo'
import { temaDoRetrato } from '@/lib/retrato-temas'

export const metadata: Metadata = {
  title: 'Retrato',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
}

interface Props {
  params: Promise<{ token: string }>
  searchParams: Promise<{ tema?: string | string[] }>
}

export default async function RetratoPage({ params, searchParams }: Props) {
  const { token } = await params
  const { tema } = await searchParams
  const { retrato } = await buscarRetrato(token)
  if (!retrato) notFound()
  return <RetratoAoVivo token={token} inicial={retrato} tema={temaDoRetrato(tema)} />
}

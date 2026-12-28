import { redirect } from 'next/navigation'

/** A página de armas virou "Equipamentos" (armas e itens). Mantém o endereço antigo funcionando. */
export default function ArmasPage() {
  redirect('/equipamentos')
}

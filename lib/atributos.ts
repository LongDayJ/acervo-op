import type { Atributo } from '@/lib/ficha-rules'

// Texto do livro básico, capítulo de atributos.
export const DESCRICAO_ATRIBUTO: Record<Atributo, { definicao: string; efeito?: string }> = {
  agi: {
    definicao:
      'Define sua coordenação motora, velocidade de reação e destreza manual. Uma pessoa com Agilidade elevada é rápida e tem movimentos precisos, como um ginasta ou dançarino.',
  },
  for: {
    definicao:
      'Determina sua potência muscular e habilidade atlética. Um personagem com Força alta tem grande capacidade física, seja por predisposição genética, treinamento constante ou modificação paranormal.',
    efeito: 'É aplicada em suas rolagens de dano corpo a corpo e com armas de arremesso.',
  },
  int: {
    definicao:
      'Mede seu raciocínio, memória e educação geral. Uma pessoa com Intelecto elevado tem raciocínio rápido e afiado, conhecimento amplo sobre diversos assuntos e habilidades que envolvem estudo, como conhecimento científico.',
    efeito: 'Você recebe treinamento em perícias adicionais igual ao seu Intelecto, e ele define o número de rituais que você pode aprender.',
  },
  pre: {
    definicao:
      'Define sua capacidade de observação, força de vontade e habilidades sociais. Um personagem com Presença alta é atento, determinado e possui boa lábia ou aparência. Pode ser uma figura agradável e descolada, ou séria e imponente.',
    efeito: 'Concede pontos de esforço adicionais por nível de exposição (NEX).',
  },
  vig: {
    definicao:
      'Determina sua saúde e resistência física. Uma pessoa com Vigor elevado pode ser grande e robusta, ou simplesmente ter bom fôlego e disposição.',
    efeito: 'Concede pontos de vida adicionais por nível de exposição.',
  },
}

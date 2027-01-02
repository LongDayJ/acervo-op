// Progressão das classes, tirada do livro.

export type ProgRow = {
  nex: string
  habilidades: string
  descricao: string
  trilha: boolean
}

const DESC_AUMENTO = 'Em NEX 20%, e novamente em NEX 50%, 80% e 95%, aumente um atributo a sua escolha em +1. Você não pode aumentar um atributo além de 5 desta forma.'
const descricaoDoGrau = (base: number): string => `Em NEX 35%, e novamente em NEX 70%, escolha um número de perícias treinadas igual a ${base} + Intelecto. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).`

export const PROGRESSAO: Record<string, ProgRow[]> = {
  combatente: [
    { nex: '5%',  trilha: false, habilidades: 'Ataque especial (2 PE, +5)',        descricao: 'Quando faz um ataque, você pode gastar 2 PE para receber +5 no teste de ataque ou na rolagem de dano. Conforme avança de NEX, você pode gastar +1 PE para receber mais bônus de +5.' },
    { nex: '10%', trilha: true,  habilidades: 'Habilidade de trilha',               descricao: '' },
    { nex: '15%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Em NEX 15%, você recebe um poder de combatente à sua escolha. Você recebe um novo poder de combatente em NEX 30% e a cada 15% de NEX subsequentes, conforme indicado na tabela.' },
    { nex: '20%', trilha: false, habilidades: 'Aumento de atributo',               descricao: DESC_AUMENTO },
    { nex: '25%', trilha: false, habilidades: 'Ataque especial (3 PE, +10)',        descricao: 'Conforme avança de NEX, você pode gastar +1 PE para receber mais bônus de +5. Em NEX 25%, pode gastar 3 PE para receber +10 no teste de ataque ou na rolagem de dano.' },
    { nex: '30%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '35%', trilha: false, habilidades: 'Grau de treinamento',               descricao: descricaoDoGrau(2) },
    { nex: '40%', trilha: true,  habilidades: 'Habilidade de trilha',               descricao: '' },
    { nex: '45%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '50%', trilha: false, habilidades: 'Aumento de atributo, versatilidade', descricao: 'Aumente um atributo a sua escolha em +1. Além disso, escolha entre receber um poder de combatente ou o primeiro poder de uma trilha de combatente que não a sua.' },
    { nex: '55%', trilha: false, habilidades: 'Ataque especial (4 PE, +15)',        descricao: 'Em NEX 55%, pode gastar 4 PE para receber +15 no teste de ataque ou na rolagem de dano.' },
    { nex: '60%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '65%', trilha: true,  habilidades: 'Habilidade de trilha',               descricao: '' },
    { nex: '70%', trilha: false, habilidades: 'Grau de treinamento',               descricao: 'Escolha um número de perícias treinadas igual a 2 + Intelecto. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).' },
    { nex: '75%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '80%', trilha: false, habilidades: 'Aumento de atributo',               descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '85%', trilha: false, habilidades: 'Ataque especial (5 PE, +20)',        descricao: 'Em NEX 85%, pode gastar 5 PE para receber +20 no teste de ataque ou na rolagem de dano.' },
    { nex: '90%', trilha: false, habilidades: 'Poder de combatente',                descricao: 'Você recebe um novo poder de combatente à sua escolha.' },
    { nex: '95%', trilha: false, habilidades: 'Aumento de atributo',               descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '99%', trilha: true,  habilidades: 'Habilidade de trilha',               descricao: '' },
  ],
  especialista: [
    { nex: '5%',  trilha: false, habilidades: 'Eclético, perito (2 PE, +1d6)',                 descricao: 'Eclético: quando faz um teste de uma perícia, você pode gastar 2 PE para receber os benefícios de ser treinado nesta perícia. Perito: escolha duas perícias nas quais você é treinado. Quando faz um teste de uma dessas perícias, você pode gastar 2 PE para somar +1d6 no resultado do teste.' },
    { nex: '10%', trilha: true,  habilidades: 'Habilidade de trilha',                          descricao: '' },
    { nex: '15%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Em NEX 15%, você recebe um poder de especialista à sua escolha. Você recebe um novo poder de especialista em NEX 30% e a cada 15% de NEX subsequentes, conforme indicado na tabela.' },
    { nex: '20%', trilha: false, habilidades: 'Aumento de atributo',                           descricao: DESC_AUMENTO },
    { nex: '25%', trilha: false, habilidades: 'Perito (3 PE, +1d8)',                            descricao: 'Conforme avança de NEX, você pode gastar +1 PE para aumentar o dado de bônus. Em NEX 25%, pode gastar 3 PE para somar +1d8 no resultado do teste.' },
    { nex: '30%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Você recebe um novo poder de especialista à sua escolha.' },
    { nex: '35%', trilha: false, habilidades: 'Grau de treinamento',                           descricao: descricaoDoGrau(5) },
    { nex: '40%', trilha: true,  habilidades: 'Engenhosidade (veterano), habilidade de trilha', descricao: 'Engenhosidade: quando usa sua habilidade Eclético, você pode gastar 2 PE adicionais para receber os benefícios de ser veterano na perícia.' },
    { nex: '45%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Você recebe um novo poder de especialista à sua escolha.' },
    { nex: '50%', trilha: false, habilidades: 'Aumento de atributo, versatilidade',             descricao: 'Aumente um atributo a sua escolha em +1. Além disso, escolha entre receber um poder de especialista ou o primeiro poder de uma trilha de especialista que não a sua.' },
    { nex: '55%', trilha: false, habilidades: 'Perito (4 PE, +1d10)',                           descricao: 'Em NEX 55%, pode gastar 4 PE para somar +1d10 no resultado do teste.' },
    { nex: '60%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Você recebe um novo poder de especialista à sua escolha.' },
    { nex: '65%', trilha: true,  habilidades: 'Habilidade de trilha',                           descricao: '' },
    { nex: '70%', trilha: false, habilidades: 'Grau de treinamento',                           descricao: 'Escolha um número de perícias treinadas igual a 5 + Intelecto. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).' },
    { nex: '75%', trilha: false, habilidades: 'Engenhosidade (expert), poder de especialista',  descricao: 'Em NEX 75%, pode gastar 4 PE adicionais para receber os benefícios de ser expert na perícia. Além disso, você recebe um novo poder de especialista à sua escolha.' },
    { nex: '80%', trilha: false, habilidades: 'Aumento de atributo',                           descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '85%', trilha: false, habilidades: 'Perito (5 PE, +1d12)',                           descricao: 'Em NEX 85%, pode gastar 5 PE para somar +1d12 no resultado do teste.' },
    { nex: '90%', trilha: false, habilidades: 'Poder de especialista',                          descricao: 'Você recebe um novo poder de especialista à sua escolha.' },
    { nex: '95%', trilha: false, habilidades: 'Aumento de atributo',                           descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '99%', trilha: true,  habilidades: 'Habilidade de trilha',                           descricao: '' },
  ],
  ocultista: [
    { nex: '5%',  trilha: false, habilidades: 'Escolhido pelo Outro Lado (1º círculo)', descricao: 'Você teve uma experiência paranormal e foi marcado pelo Outro Lado. Você pode lançar rituais de 1º círculo. Você começa com três rituais de 1º círculo e aprende um ritual adicional a cada avanço de NEX.' },
    { nex: '10%', trilha: true,  habilidades: 'Habilidade de trilha',                   descricao: '' },
    { nex: '15%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Em NEX 15%, você recebe um poder de ocultista à sua escolha. Você recebe um novo poder de ocultista em NEX 30% e a cada 15% de NEX subsequentes, conforme indicado na tabela.' },
    { nex: '20%', trilha: false, habilidades: 'Aumento de atributo',                   descricao: DESC_AUMENTO },
    { nex: '25%', trilha: false, habilidades: 'Escolhido pelo Outro Lado (2º círculo)', descricao: 'Você pode agora lançar rituais de 2º círculo. Além disso, aprende um ritual de qualquer círculo que possa lançar.' },
    { nex: '30%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '35%', trilha: false, habilidades: 'Grau de treinamento',                   descricao: descricaoDoGrau(3) },
    { nex: '40%', trilha: true,  habilidades: 'Habilidade de trilha',                   descricao: '' },
    { nex: '45%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '50%', trilha: false, habilidades: 'Aumento de atributo, versatilidade',    descricao: 'Aumente um atributo a sua escolha em +1. Além disso, escolha entre receber um poder de ocultista ou o primeiro poder de uma trilha de ocultista que não a sua.' },
    { nex: '55%', trilha: false, habilidades: 'Escolhido pelo Outro Lado (3º círculo)', descricao: 'Você pode agora lançar rituais de 3º círculo.' },
    { nex: '60%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '65%', trilha: true,  habilidades: 'Habilidade de trilha',                   descricao: '' },
    { nex: '70%', trilha: false, habilidades: 'Grau de treinamento',                   descricao: 'Escolha um número de perícias treinadas igual a 3 + Intelecto. Seu grau de treinamento nessas perícias aumenta em um (de treinado para veterano ou de veterano para expert).' },
    { nex: '75%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '80%', trilha: false, habilidades: 'Aumento de atributo',                   descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '85%', trilha: false, habilidades: 'Escolhido pelo Outro Lado (4º círculo)', descricao: 'Você pode agora lançar rituais de 4º círculo.' },
    { nex: '90%', trilha: false, habilidades: 'Poder de ocultista',                     descricao: 'Você recebe um novo poder de ocultista à sua escolha.' },
    { nex: '95%', trilha: false, habilidades: 'Aumento de atributo',                   descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '99%', trilha: true,  habilidades: 'Habilidade de trilha',                   descricao: '' },
  ],
  sobrevivente: [
    { nex: '1', trilha: false, habilidades: 'Empenho',              descricao: 'Você recebe a habilidade Empenho.' },
    { nex: '2', trilha: true,  habilidades: 'Habilidade de trilha', descricao: '' },
    { nex: '3', trilha: false, habilidades: 'Aumento de atributo',  descricao: 'Aumente um atributo a sua escolha em +1.' },
    { nex: '4', trilha: true,  habilidades: 'Habilidade de trilha', descricao: '' },
    { nex: '5', trilha: false, habilidades: 'Cicatrizado',          descricao: 'Você recebe a habilidade Cicatrizado.' },
  ],
}

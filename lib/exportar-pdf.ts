/**
 * Preenche a "Ficha de Personagem Editável (por Kyuu)" com os dados da ficha do site.
 * O modelo em branco fica em modelos/ e o preenchimento acontece no navegador.
 */

import { TIPO_DANO } from '@/lib/arma-rotulos'
import { AnnotationFlags, PDFDocument, type PDFForm } from 'pdf-lib'
import { ataqueEquipado, criticoDoAtaque, danoDoAtaque, nomeDoAtaque, testeDeAtaque } from '@/lib/ataque'
import {
  PERICIAS,
  totalDaPericia,
  calcularCarga,
  defesaAtual, deslocamentoAtual,
  categoriaEfetiva,
  grauDaPericia,
  GRAUS,
  limiteDeGasto,
  patenteDaFicha,
  usaDeterminacao,
} from '@/lib/ficha-rules'
import { espacosDoItem } from '@/lib/efeitos-modificacao'
import type { FichaPersonagem } from '@/lib/types'

const LINHAS_DE_ATAQUE = 5
const LINHAS_DE_ITEM = 22
const LINHAS_DE_HABILIDADE = 20

export interface FichaExportada {
  bytes: Uint8Array
  /** O que não coube no PDF. */
  avisos: string[]
}

export class ModeloInvalido extends Error {
  constructor() {
    super('Este arquivo não é a ficha editável esperada (Ficha de Personagem, por Kyuu).')
  }
}

/** A fonte do PDF só desenha os caracteres do WinAnsi; o resto quebraria a geração. */
function textoSeguro(valor: string): string {
  return valor
    .normalize('NFC')
    .replace(/\r\n?/g, '\n')
    .replace(/−/g, '-')
    .replace(/→/g, '->')
    .replace(/[^\n\x20-\x7E\xA0-\xFF€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ]/g, '')
}

/** Tira as marcas de markdown, que no PDF apareceriam como texto. */
const semMarkdown = (valor: string): string => valor.replace(/\*\*|__|`/g, '').replace(/^#{1,6}\s+/gm, '')

const emUmaLinha = (valor: string): string => textoSeguro(semMarkdown(valor)).replace(/\s*\n\s*/g, ' ').trim()

function escritor(form: PDFForm) {
  const existentes = new Set(form.getFields().map((f) => f.getName()))

  return {
    existentes,
    texto(nome: string, valor: string | number | null | undefined, tamanho?: number) {
      if (!existentes.has(nome) || valor === null || valor === undefined) return
      const campo = form.getTextField(nome)
      const bruto = String(valor)
      campo.setText(campo.isMultiline() ? textoSeguro(semMarkdown(bruto)) : emUmaLinha(bruto))
      // 0 = o tamanho da letra se ajusta ao campo.
      if (tamanho !== undefined) campo.setFontSize(tamanho)
    },
    escolha(nome: string, valor: string | number | null | undefined) {
      if (!existentes.has(nome) || valor === null || valor === undefined || valor === '') return
      const campo = form.getDropdown(nome)
      const procurado = String(valor).trim().toLowerCase()
      const opcao = campo.getOptions().find((o) => o.trim().toLowerCase() === procurado)
      // Origem ou classe feita pelo jogador não está na lista: o campo passa a aceitar texto livre.
      if (!opcao) campo.enableEditing()
      campo.select(opcao ?? emUmaLinha(String(valor)))
    },
  }
}

type Regra = 'nex' | 'nivel' | 'patente'

/** Ordem das três bolinhas em "Evolução do personagem" e os campos que cada uma mostra. */
const REGRAS: ReadonlyArray<Regra> = ['nex', 'nivel', 'patente']

/** [campo, índice do desenho do campo, regras em que aparece] */
const CAMPOS_DA_REGRA: ReadonlyArray<readonly [string, number, ReadonlyArray<Regra>]> = [
  ['NEX', 0, ['nex']],
  ['Nível/NEX - Nível', 0, ['nivel']],
  ['Nível/NEX - NEX', 0, ['nivel']],
  ['Patente', 0, ['patente']],
  ['Patente', 1, ['patente']],
  ['Patente - Inventário', 0, ['nex', 'nivel']],
]

/**
 * No modelo esses campos vêm ocultos e só aparecem quando alguém clica na bolinha. O clique não
 * acontece aqui, então a bolinha é marcada e a visibilidade ajustada à mão.
 */
function marcarRegra(form: PDFForm, regra: Regra) {
  const existentes = new Set(form.getFields().map((f) => f.getName()))
  if (existentes.has('Botão - Regra Opcional')) {
    const bolinhas = form.getRadioGroup('Botão - Regra Opcional')
    const opcao = bolinhas.getOptions()[REGRAS.indexOf(regra)]
    if (opcao) bolinhas.select(opcao)
  }
  for (const [nome, indice, regras] of CAMPOS_DA_REGRA) {
    if (!existentes.has(nome)) continue
    const desenho = form.getField(nome).acroField.getWidgets()[indice]
    const oculto = !regras.includes(regra)
    desenho?.setFlagTo(AnnotationFlags.NoView, oculto)
    desenho?.setFlagTo(AnnotationFlags.Hidden, false)
  }
}

export async function preencherFichaPdf(modelo: ArrayBuffer, ficha: FichaPersonagem, jogador: string | null): Promise<FichaExportada> {
  let doc: PDFDocument
  try {
    doc = await PDFDocument.load(modelo)
  } catch {
    throw new ModeloInvalido()
  }
  const { existentes, texto, escolha } = escritor(doc.getForm())
  if (!['Personagem', 'AGI', 'Item 1', 'Habilidade/Ritual 1'].every((n) => existentes.has(n))) throw new ModeloInvalido()

  const avisos: string[] = []
  const patente = patenteDaFicha(ficha.prestigio)

  // ——— Identificação e atributos ———
  texto('Personagem', ficha.nome, 0)
  texto('Jogador', jogador, 0)
  escolha('Origem', ficha.origem)
  escolha('Classe', ficha.classe)
  texto('AGI', ficha.agi)
  texto('FOR', ficha.forAttr)
  texto('INT', ficha.intAttr)
  texto('PRE', ficha.pre)
  texto('VIG', ficha.vig)

  // ——— Recursos ———
  texto('PV', ficha.pvMax)
  texto('PV Atuais', ficha.pvAtual ?? ficha.pvMax)
  if (usaDeterminacao(ficha)) {
    texto('PD', ficha.peMax)
    texto('PD Atuais', ficha.peAtual ?? ficha.peMax)
  } else {
    texto('PE', ficha.peMax)
    texto('PE Atuais', ficha.peAtual ?? ficha.peMax)
    texto('SAN', ficha.sanMax)
    texto('SAN Atual', ficha.sanMax - ficha.sanPerdida)
  }

  // ——— Defesa e deslocamento ———
  texto('DEF', defesaAtual(ficha))
  texto('DEF - Equip', ficha.defesaEquip)
  texto('DEF - Outros', ficha.defesaOutros)
  texto('DESL', deslocamentoAtual(ficha).texto, 0)
  texto('Proteção', ficha.protecao, 0)
  texto('Resistências', ficha.resistencias, 0)

  // ——— Perícias ———
  for (const { nome } of PERICIAS) {
    const entrada = ficha.pericias[nome]
    const treino = GRAUS.find((g) => g.grau === grauDaPericia(entrada))?.bonus ?? 0
    // Um dos campos do modelo tem um espaço sobrando no nome.
    const campoDeTreino = existentes.has(`${nome} - Treino`) ? `${nome} - Treino` : `${nome} - Treino `
    escolha(campoDeTreino, treino)
    texto(`${nome} - Outros`, entrada?.bonus || '')
    texto(`${nome} - Bônus`, totalDaPericia(ficha, nome))
  }

  // ——— Ataques ———
  const ataques = ficha.armas.filter((a) => ataqueEquipado(ficha, a))
  ataques.slice(0, LINHAS_DE_ATAQUE).forEach((a, i) => {
    const teste = testeDeAtaque(ficha, a)
    const dados = teste.atributo > 0 ? `${teste.atributo}d20` : '2d20 (menor)'
    const bonus = teste.bonus ? `${teste.bonus > 0 ? '+' : ''}${teste.bonus}` : ''
    const nome = nomeDoAtaque(ficha, a)
    texto(`Ataque ${i + 1}`, nome === a.nome ? nome : `${nome}: ${a.nome}`, 0)
    texto(`Teste ${i + 1}`, `${dados}${bonus}`, 0)
    texto(`Dano ${i + 1}`, danoDoAtaque(ficha, a), 0)
    texto(`Crítico/Alcance/Especial ${i + 1}`, [criticoDoAtaque(ficha, a), a.alcance, TIPO_DANO[a.tipo] ?? a.tipo].filter(Boolean).join(' / '), 0)
  })
  if (ataques.length > LINHAS_DE_ATAQUE) avisos.push(`${ataques.length - LINHAS_DE_ATAQUE} ataque(s)`)

  // ——— Patente e inventário ———
  escolha('Patente', patente.nome)
  escolha('Patente - Inventário', patente.nome)
  escolha('Limite de Crédito', patente.credito)
  texto('Pontos de Prestígio', ficha.prestigio)
  texto('Limite de Itens I', patente.itens.i)
  texto('Limite de Itens II', patente.itens.ii)
  texto('Limite de Itens III', patente.itens.iii)
  texto('Limite de Itens IV', patente.itens.iv)
  const carga = calcularCarga(ficha)
  texto('Carga Máx', carga.limite)
  texto('Carga Atual', carga.usados)
  texto('Limite de PE/PD', limiteDeGasto(ficha))

  ficha.itens.slice(0, LINHAS_DE_ITEM).forEach((item, i) => {
    const mods = (item.modificacoes ?? []).map((m) => m.nome).join(', ')
    const nome = item.apelido ? `${item.apelido}: ${item.nome}` : item.nome
    texto(`Item ${i + 1}`, mods ? `${nome} (${mods})` : nome, 0)
    texto(`Item - Categoria ${i + 1}`, categoriaEfetiva(item))
    texto(`Item - Espaços ${i + 1}`, espacosDoItem(item))
  })
  if (ficha.itens.length > LINHAS_DE_ITEM) avisos.push(`${ficha.itens.length - LINHAS_DE_ITEM} item(ns)`)

  // ——— Evolução do personagem ———
  escolha('NEX', ficha.nex)
  escolha('Nível/NEX - Nível', ficha.nivelExperiencia)
  texto('Nível/NEX - NEX', ficha.nex)
  marcarRegra(doc.getForm(), ficha.regraPatente ? 'patente' : ficha.regraNexExperiencia ? 'nivel' : 'nex')

  // ——— Habilidades e rituais ———
  const habilidades: { nome: string; descricao: string }[] = [
    ...ficha.poderesClasse,
    ...ficha.poderesParanormais.map((p) => ({ nome: p.nome, descricao: [p.elemento, p.descricao].filter(Boolean).join(': ') })),
    ...([ficha.rituais.c1, ficha.rituais.c2, ficha.rituais.c3, ficha.rituais.c4].flatMap((lista, circulo) =>
      lista.map((r) => ({ nome: r.nome, descricao: `${circulo + 1}º círculo. ${r.descricao}` })),
    )),
  ]
  habilidades.slice(0, LINHAS_DE_HABILIDADE).forEach((h, i) => {
    texto(`Habilidade/Ritual ${i + 1}`, h.nome, 0)
    texto(`Habilidade/Ritual - Descritivo ${i + 1}`, h.descricao, 0)
  })
  if (habilidades.length > LINHAS_DE_HABILIDADE) avisos.push(`${habilidades.length - LINHAS_DE_HABILIDADE} habilidade(s) ou ritual(is)`)

  // ——— O que não tem campo próprio ———
  const anotacoes = [
    ['Trilha', ficha.trilha],
    ['Afinidade', ficha.afinidade],
    ['Proficiências', ficha.proficiencias],
    ['Aparência', ficha.aparenciaTexto],
    ['Transtornos', ficha.transtornos],
    ['Background', ficha.background],
    ['Notas', ficha.notas],
  ]
    .filter((linha): linha is [string, string] => Boolean(linha[1]?.trim()))
    .map(([rotulo, valor]) => `${rotulo}: ${semMarkdown(valor).trim()}`)
    .join('\n')
  texto('Anotações', anotacoes, anotacoes.length > 600 ? 6 : 8)

  return { bytes: await doc.save(), avisos }
}

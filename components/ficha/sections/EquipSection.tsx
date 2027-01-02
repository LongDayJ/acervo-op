'use client'

import { CampoComRascunho, lerInteiro } from './StatsSection'
import { useConfirmacao } from '@/components/ConfirmDialog'
import { useState } from 'react'
import { ATRIBUTO_NOME, PERICIAS, calcularCarga, capacidadeSugerida, patenteDaFicha, PATENTES, type Atributo, categoriaEfetiva, atributoDaPericia } from '@/lib/ficha-rules'
import { ataqueEquipado, ataqueADistancia, criticoDoAtaque, danoDoAtaque, itemDoAtaque, nomeDoAtaque, nomeNoLivro, nomePadraoDoAtaque, periciaDoAtaque, testeDeAtaque, rajadaDoAtaque } from '@/lib/ataque'
import { catalogoItens } from '@/actions/catalogo'
import type { ArmaFichaItem, CategoriaItem, EquipItem, LimiteItens } from '@/lib/types'
import IconeD20 from '../IconeD20'
import { ALCANCE, TIPO_DANO } from '@/lib/arma-rotulos'
import { combina } from '@/lib/busca'
import { empilharItens, gastarTiros, restanteDoPacote, municaoDaArma, municaoDoItem, tirosDisponiveis, type TipoDeMunicao } from '@/lib/municao'
import BuscaComSugestoes from '../BuscaComSugestoes'
import Cartuchos from '../Cartuchos'
import { TIPO_PROTECAO } from '@/lib/protecao'
import { comElemento, lerComponente, type ElementoDeComponente } from '@/lib/componentes'
import { lerItemDePericia, vestimentaRepetida } from '@/lib/kit'
import { nomeDoItem } from '@/lib/item'
import EspacosDeCarga, { Icone, iconeDaArmaPorNome, iconeDoEquipamentoPorNome, type IconeDeItem, type Ocupante } from '../EspacosDeCarga'
import { Check, ChevronDown, Plus, Wrench } from 'lucide-react'
import { GiKnapsack } from '@/components/desenhos-comuns'
import SeletorCatalogo from '../SeletorCatalogo'
import { CabecalhoHabilidade, TARJA } from '../HabilidadeVisual'
import { nomeDoRitual } from '../RitualVisual'
import { Etiqueta } from '@/components/catalogo/catalogo-base'
import { danoCritico, danoCriticoBrutal, espacosDoItem, lerCritico } from '@/lib/efeitos-modificacao'
import { novaPosicao } from '@/lib/posicao'
import { AJUDA_DA_FORMULA, formulaValida } from '@/lib/dice'
import EditorDeAtaque, { type DadosDoAtaque } from '../EditorDeAtaque'
import EditorDeItem from '../EditorDeItem'
import DadosDoItem, { type DadosEditados } from '../DadosDoItem'
import RodapeDoCartao, { botaoDoRodape } from '../RodapeDoCartao'
import { useFicha } from '../FichaContext'
import { useRoll } from '../RollContext'
import { useCondicoes } from '../CondicoesContext'
import { useDesfazer } from '../DesfazerContext'
import { useModoJogo } from '../JogoContext'
import { useModoFoco } from '../FocoContext'
import { useEdicao } from '../EdicaoContext'
import type { ArmaCatalogo } from '@/lib/types'
import type { ItemCatalogo } from '@/actions/catalogo'

const campo =
  'rounded border border-border bg-background px-2 py-1 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-ring'
const adicionar = 'rounded border border-dashed border-border p-3'
const rotuloDeCampo = 'flex min-w-0 flex-col gap-1 text-xs font-extrabold uppercase tracking-wider text-foreground dark:text-slate-100'
const campoCheio =
  'min-h-9 w-full min-w-0 rounded border border-border bg-background px-2 text-sm font-medium normal-case tracking-normal text-foreground focus:outline-none focus:ring-1 focus:ring-ring'

/** Cor da tarja da perícia do ataque; outra perícia escolhida à mão fica neutra. */
const COR_DA_PERICIA: Record<string, string> = {
  Luta: 'bg-orange-600 text-white',
  Pontaria: 'bg-sky-600 text-white',
}

const ATRIBUTOS: Atributo[] = ['for', 'agi', 'int', 'vig', 'pre']

/** Não usa crypto.randomUUID: ele só existe em HTTPS ou localhost. */
const novoId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`

// ——— Ataques (aba Combate) ———

export function ArmasSection({ catalogo = [] }: { catalogo?: ArmaCatalogo[] }) {
  const { pedir, dialogo } = useConfirmacao()
  const { ficha, update, podeEditar } = useFicha()
  const { mudar } = useDesfazer()
  const { jogo } = useModoJogo()
  const { foco } = useModoFoco()
  const [rascunho, setRascunho] = useState({ nome: '', dano: '', critico: '', alcance: '', tipo: '', pericia: '', bonusAtaque: '0', atributoDano: '' })
  const { rolarPericia, rolarFormula: rolarLivre } = useRoll()
  const { efeitos } = useCondicoes()
  const [filtro, setFiltro] = useState('')
  const [periciaFiltrada, setPericiaFiltrada] = useState<string | null>(null)
  const [tipoFiltrado, setTipoFiltrado] = useState<string | null>(null)
  const [aberta, setAberta] = useState<number | null>(null)
  /** Só o cartão aberto pode estar em edição. */
  const [editandoAtaque, setEditandoAtaque] = useState(false)
  const [novo, setNovo] = useState(false)
  /** Ataque cujo dano não pôde ser rolado (no crítico, a fórmula pode passar do limite de dados). */
  const [semDano, setSemDano] = useState<number | null>(null)

  // Remover uma arma do inventário tira o ataque dela: o cartão aberto continua no mesmo ataque.
  const [armasVistas, setArmasVistas] = useState(ficha.armas)
  if (armasVistas !== ficha.armas) {
    const posicao = novaPosicao(armasVistas, ficha.armas, aberta)
    setArmasVistas(ficha.armas)
    setSemDano(novaPosicao(armasVistas, ficha.armas, semDano))
    setAberta(posicao)
    if (posicao === null) setEditandoAtaque(false)
  }

  function addArma(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const arma: ArmaFichaItem = {
      nome: rascunho.nome.trim(),
      dano: rascunho.dano.trim(),
      critico: rascunho.critico.trim(),
      alcance: rascunho.alcance.trim(),
      tipo: rascunho.tipo.trim(),
      // Ataque não pesa: quem ocupa carga é a arma no inventário.
      espacos: 0,
    }
    if (rascunho.pericia) arma.pericia = rascunho.pericia
    const bonus = Math.trunc(Number(rascunho.bonusAtaque)) || 0
    if (bonus !== 0) arma.bonusAtaque = bonus
    if (rascunho.atributoDano) arma.atributoDano = rascunho.atributoDano as Atributo
    if (!arma.nome) return
    if (!formulaValida(arma.dano)) {
      const campoDano = e.currentTarget.elements.namedItem('dano') as HTMLInputElement
      campoDano.setCustomValidity(AJUDA_DA_FORMULA)
      campoDano.reportValidity()
      campoDano.addEventListener('input', () => campoDano.setCustomValidity(''), { once: true })
      return
    }
    const capacidade = catalogo.find((c) => c.nome.toLowerCase() === arma.nome.toLowerCase())?.capacidade ?? capacidadeSugerida(arma.nome)
    if (capacidade !== null) arma.capacidade = capacidade
    // Arma do inventário sem ataque: o novo se liga a ela e herda o pente como estava.
    const indice = ficha.itens.findIndex((x) => x.tipo === 'Arma' && x.nome === arma.nome && !ficha.armas.some((a) => itemDoAtaque(ficha, a) === x))
    if (indice < 0) update({ armas: [...ficha.armas, arma] })
    else {
      const item = ficha.itens[indice]
      const id = item.id ?? novoId()
      update({
        ...(item.id ? {} : { itens: ficha.itens.map((x, idx) => (idx === indice ? { ...x, id } : x)) }),
        armas: [...ficha.armas, { ...arma, itemId: id, municao: item.municao }],
      })
    }
    setRascunho({ nome: '', dano: '', critico: '', alcance: '', tipo: '', pericia: '', bonusAtaque: '0', atributoDano: '' })
    setNovo(false)
  }

  /** Ao escolher uma arma do catálogo (datalist), preenche os demais campos. */
  function mudarNome(valor: string) {
    const achada = catalogo.find((c) => c.nome.toLowerCase() === valor.trim().toLowerCase())
    setRascunho(achada ? { ...rascunho, nome: achada.nome, dano: achada.dano, critico: achada.critico, alcance: achada.alcance, tipo: achada.tipo, pericia: achada.pericia ?? '', atributoDano: achada.atributoDano ?? '' } : { ...rascunho, nome: valor })
  }

  function removeArma(i: number) {
    const item = itemDoAtaque(ficha, ficha.armas[i])
    mudar(`Removeu o ataque ${nomeDoAtaque(ficha, ficha.armas[i])}`, {
      // Sem isto, apagar e recriar o ataque encheria o pente de graça.
      ...(item ? { itens: ficha.itens.map((x) => (x === item ? { ...x, municao: ficha.armas[i].municao } : x)) } : {}),
      armas: ficha.armas.filter((_, idx) => idx !== i),
    })
    setAberta(null)
  }

  /** Máximo de munição: o ajustado no ataque ou, na falta, o cadastrado na arma de mesmo nome. */
  function capacidadeDe(a: ArmaFichaItem): number {
    if (a.capacidade !== undefined) return a.capacidade
    const nome = nomeNoLivro(a.nome)
    return catalogo.find((c) => c.nome.toLowerCase() === nome.toLowerCase())?.capacidade ?? capacidadeSugerida(nome) ?? 0
  }

  /** Contagem de munição só vale com a regra ligada, em arma à distância com máximo maior que zero. */
  const usaMunicao = (a: ArmaFichaItem) => ficha.regraMunicao && ataqueADistancia(a) && capacidadeDe(a) > 0
  const municaoAtual = (a: ArmaFichaItem) => Math.max(0, Math.min(a.municao ?? capacidadeDe(a), capacidadeDe(a)))

  /** Arma do catálogo, ou ataque com o nome da arma que usa. O resto foi criado à mão e troca de nome. */
  function ehDoLivro(a: ArmaFichaItem): boolean {
    const nome = nomeNoLivro(a.nome)
    return itemDoAtaque(ficha, a)?.nome === nome || catalogo.some((c) => c.nome.toLowerCase() === nome.toLowerCase())
  }

  /** Salva a edição e, se a arma mudou, liga o ataque à nova (−1 desliga). */
  function salvarAtaque(i: number, dados: DadosDoAtaque, indice: number, capacidade: number | null) {
    const atual = ficha.armas[i]
    const anterior = itemDoAtaque(ficha, atual)
    const editado: ArmaFichaItem = { ...atual, ...dados }
    // Zero fica gravado: desliga a contagem nesta arma, sem voltar ao valor do catálogo.
    if (capacidade !== null && capacidade !== capacidadeDe(atual)) {
      editado.capacidade = capacidade
      editado.municao = capacidade > 0 ? Math.min(atual.municao ?? capacidade, capacidade) : undefined
    }
    const trocar = (novo: ArmaFichaItem) => ficha.armas.map((x, idx) => (idx === i ? novo : x))
    setEditandoAtaque(false)

    if (indice === (anterior ? ficha.itens.indexOf(anterior) : -1)) {
      update({ armas: trocar(editado) })
      return
    }
    const item = indice < 0 ? undefined : ficha.itens[indice]
    const id = item ? (item.id ?? novoId()) : ''
    // As balas ficam na arma que sai; a que entra traz as dela, sem nunca somar.
    const municao = item?.municao === undefined ? editado.municao : Math.min(item.municao, editado.municao ?? item.municao)
    update({
      itens: ficha.itens.map((x, idx) => {
        if (idx === indice) return { ...x, id }
        return x === anterior ? { ...x, municao: atual.municao } : x
      }),
      armas: trocar({ ...editado, itemId: id, municao }),
    })
  }

  /** Balas para atirar: as do pente ou, em arma sem pente, as dos pacotes. */
  function tirosNaArma(a: ArmaFichaItem): number {
    if (usaMunicao(a)) return municaoAtual(a)
    const direto = pacoteDireto(a)
    return direto ? tirosDisponiveis(ficha.itens, direto) : Number.POSITIVE_INFINITY
  }

  function atacar(a: ArmaFichaItem, i: number, emRajada = false) {
    const rajada = emRajada ? rajadaDoAtaque(ficha, a) : null
    const gasto = rajada?.balas || 1
    if (semTiro(a) || tirosNaArma(a) < gasto) return
    const direto = pacoteDireto(a)
    const gastou = `${nomeDoAtaque(ficha, a)}: −${gasto} de munição`
    if (usaMunicao(a)) mudar(gastou, { armas: ficha.armas.map((x, idx) => (idx === i ? { ...x, municao: municaoAtual(a) - gasto } : x)) })
    else if (direto) mudar(gastou, { itens: gastarTiros(ficha.itens, direto, gasto).itens })
    const teste = testeDeAtaque(ficha, a)
    const nome = rajada ? `${nomeDoAtaque(ficha, a)} em rajada` : nomeDoAtaque(ficha, a)
    const condicao = efeitos.dados({
      atributo: atributoDaPericia(ficha, teste.pericia),
      pericia: teste.pericia,
      ataque: teste.pericia === 'Luta' ? 'corpo-a-corpo' : 'distancia',
    })
    const aviso = condicao.valor ? ` −${condicao.valor}d20 ${condicao.causa}` : ''
    const ataque = rolarPericia(`Ataque: ${nome} (${teste.pericia})${aviso}`, teste.atributo, teste.bonus, (rajada?.penalidade ?? 0) + condicao.valor)
    const dano = danoDoAtaque(ficha, a, rajada?.dados)
    // Crítico é o d20 escolhido dentro da margem da arma. O dano sai junto.
    const { margem, multiplicador } = lerCritico(criticoDoAtaque(ficha, a))
    let rolou: boolean
    if (ataque.escolhido < margem) rolou = rolarLivre(dano, `Dano: ${nome}`)
    else if (ficha.regraCriticoBrutal) {
      const brutal = danoCriticoBrutal(dano, multiplicador)
      rolou = rolarLivre(brutal.formula, `Crítico brutal: ${nome} (x${multiplicador}, ${brutal.garantido} garantido)`)
    } else rolou = rolarLivre(danoCritico(dano, multiplicador), `Dano crítico: ${nome} (x${multiplicador})`)
    setSemDano(rolou ? null : i)
  }

  const danoDe = (a: ArmaFichaItem) => danoDoAtaque(ficha, a)
  const periciaComBonus = (a: ArmaFichaItem) => `${periciaDoAtaque(a)}${a.bonusAtaque ? ` ${a.bonusAtaque > 0 ? '+' : ''}${a.bonusAtaque}` : ''}`

  const nomeDoTipo = (a: ArmaFichaItem) => TIPO_DANO[a.tipo] ?? a.tipo
  const nomeDoAlcance = (a: ArmaFichaItem) => ALCANCE[a.alcance] ?? (a.alcance || (ataqueADistancia(a) ? '' : 'Corpo a corpo'))

  // Botões rápidos: só quando há mais de um valor para escolher.
  const equipadas = ficha.armas.filter((a) => ataqueEquipado(ficha, a))
  const pericias = [...new Set(equipadas.map(periciaDoAtaque))].sort()
  const tipos = [...new Set(equipadas.map(nomeDoTipo).filter(Boolean))].sort()
  // Valor que sumiu da ficha (ataque removido) deixa de filtrar.
  const pericia = pericias.length > 1 && periciaFiltrada && pericias.includes(periciaFiltrada) ? periciaFiltrada : null
  const tipo = tipos.length > 1 && tipoFiltrado && tipos.includes(tipoFiltrado) ? tipoFiltrado : null

  // Mantém o índice original para editar e remover a arma certa mesmo com o filtro ligado.
  const visiveis = ficha.armas
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => ataqueEquipado(ficha, a))
    .filter(({ a }) => (!pericia || periciaDoAtaque(a) === pericia) && (!tipo || nomeDoTipo(a) === tipo))
    .filter(({ a }) =>
      combina([a.nome, nomeDoAtaque(ficha, a), nomeDoTipo(a), nomeDoAlcance(a), periciaDoAtaque(a), ...(itemDoAtaque(ficha, a)?.modificacoes?.map((m) => m.nome) ?? [])], filtro),
    )

  /** Pacote que o ataque usa, pela arma vinculada. Só à distância. */
  const tipoDeMunicao = (a: ArmaFichaItem) => (ataqueADistancia(a) ? municaoDaArma(itemDoAtaque(ficha, a)?.nome ?? a.nome) : null)

  /** Arma sem pente (arco, bazuca...): com a contagem, cada ataque sai direto do pacote. */
  const pacoteDireto = (a: ArmaFichaItem): TipoDeMunicao | null => (ficha.regraMunicao && capacidadeDe(a) === 0 ? tipoDeMunicao(a) : null)

  function semTiro(a: ArmaFichaItem): boolean {
    if (usaMunicao(a)) return municaoAtual(a) <= 0
    const direto = pacoteDireto(a)
    return direto !== null && tirosDisponiveis(ficha.itens, direto) === 0
  }

  /** O pente recebe só o que falta, tirado dos pacotes. Arma fora da lista enche sem gastar. */
  function recarregar(a: ArmaFichaItem, i: number) {
    const tipo = tipoDeMunicao(a)
    const falta = capacidadeDe(a) - municaoAtual(a)
    const retirada = tipo ? gastarTiros(ficha.itens, tipo, falta) : null
    const municao = municaoAtual(a) + (retirada ? retirada.gastos : falta)
    mudar(`Recarregou ${nomeDoAtaque(ficha, a)}`, {
      armas: ficha.armas.map((x, idx) => (idx === i ? { ...x, municao } : x)),
      ...(retirada ? { itens: retirada.itens } : {}),
    })
  }

  function alternar(i: number) {
    setAberta(aberta === i ? null : i)
    setEditandoAtaque(false)
  }

  function abrirAtaque(i: number) {
    setFiltro('')
    setAberta(i)
    setEditandoAtaque(false)
    // Espera a lista voltar inteira antes de rolar até o cartão.
    requestAnimationFrame(() => document.getElementById(`ataque-${i}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }))
  }

  const botaoDeFiltro = (rotulo: string, ativo: boolean, alternar: () => void) => (
    <button
      key={rotulo}
      type="button"
      aria-pressed={ativo}
      onClick={alternar}
      className={`h-8 rounded-full border px-2.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
        ativo ? 'border-primary bg-primary/10 text-primary-forte' : 'border-border text-foreground hover:bg-accent dark:text-slate-100'
      }`}
    >
      {rotulo}
    </button>
  )

  return (
    <section className="space-y-3" aria-label="Ataques">
      <div className="flex items-center gap-2">
        <BuscaComSugestoes
          rotulo="Buscar ataque"
          valor={filtro}
          onMudar={setFiltro}
          sugestoes={visiveis.map(({ a, i }) => ({ id: i, titulo: nomeDoAtaque(ficha, a), detalhe: [periciaDoAtaque(a), nomeDoTipo(a), danoDe(a)].filter(Boolean).join(' · ') }))}
          onEscolher={abrirAtaque}
        />
        {!jogo && podeEditar && (
          <button
            type="button"
            onClick={() => setNovo((v) => !v)}
            aria-expanded={novo}
            aria-label="Novo ataque"
            className="flex min-h-10 shrink-0 items-center gap-1 rounded border border-primary px-3 text-sm font-semibold text-foreground hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Novo
          </button>
        )}
      </div>

      {(pericias.length > 1 || tipos.length > 1) && (
        <div role="group" aria-label="Filtros rápidos de ataque" className="flex flex-wrap gap-1.5">
          {pericias.length > 1 && pericias.map((p) => botaoDeFiltro(p, pericia === p, () => setPericiaFiltrada(pericia === p ? null : p)))}
          {tipos.length > 1 && tipos.map((n) => botaoDeFiltro(n, tipo === n, () => setTipoFiltrado(tipo === n ? null : n)))}
        </div>
      )}

      {novo && (
        <form onSubmit={addArma} className="grid grid-cols-2 gap-x-3 gap-y-2.5 rounded-lg border border-border bg-muted/20 p-3">
          <div className="col-span-2">
            <Etiqueta>Novo ataque</Etiqueta>
          </div>
          <div className={`${rotuloDeCampo} col-span-2`}>
            <span aria-hidden="true">Nome</span>
            {/* A lista fica fora do rótulo: caixa e tipografia voltam ao normal aqui. */}
            <div className="font-medium normal-case tracking-normal">
              <BuscaComSugestoes
                rotulo="Nome do ataque"
                exemplo="Escolha do catálogo ou digite"
                valor={rascunho.nome}
                onMudar={mudarNome}
                sugestoes={catalogo.flatMap((arma, id) =>
                  combina([arma.nome], rascunho.nome)
                    ? [{ id, titulo: arma.nome, detalhe: [arma.dano, arma.critico, arma.alcance || 'Corpo a corpo'].filter(Boolean).join(' · ') }]
                    : [],
                )}
                onEscolher={(id) => mudarNome(catalogo[id].nome)}
                abreVazio
                focarAoMontar
                obrigatorio
              />
            </div>
          </div>
          <label className={rotuloDeCampo}>
            Dano
            <input name="dano" required value={rascunho.dano} onChange={(e) => setRascunho({ ...rascunho, dano: e.target.value })} placeholder="1d6" className={campoCheio} />
          </label>
          <label className={rotuloDeCampo}>
            Atributo somado ao dano
            <select value={rascunho.atributoDano} onChange={(e) => setRascunho({ ...rascunho, atributoDano: e.target.value })} className={campoCheio}>
              <option value="">Nenhum</option>
              {ATRIBUTOS.map((k) => (
                <option key={k} value={k}>{ATRIBUTO_NOME[k]}</option>
              ))}
            </select>
          </label>
          <label className={rotuloDeCampo}>
            Crítico
            <input name="critico" value={rascunho.critico} onChange={(e) => setRascunho({ ...rascunho, critico: e.target.value })} placeholder="19/x2" className={campoCheio} />
          </label>
          <label className={rotuloDeCampo}>
            Tipo de dano
            <select value={rascunho.tipo} onChange={(e) => setRascunho({ ...rascunho, tipo: e.target.value })} className={campoCheio}>
              <option value="">Nenhum</option>
              {Object.entries(TIPO_DANO).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>{rotulo}</option>
              ))}
            </select>
          </label>
          <label className={rotuloDeCampo}>
            Perícia
            <select value={rascunho.pericia} onChange={(e) => setRascunho({ ...rascunho, pericia: e.target.value })} className={campoCheio}>
              <option value="">Automática</option>
              {PERICIAS.map((p) => (
                <option key={p.nome} value={p.nome}>{p.nome}</option>
              ))}
            </select>
          </label>
          <label className={rotuloDeCampo}>
            Bônus de ataque
            <input type="number" value={rascunho.bonusAtaque} onChange={(e) => setRascunho({ ...rascunho, bonusAtaque: e.target.value })} className={campoCheio} />
          </label>
          <label className={`${rotuloDeCampo} col-span-2`}>
            Alcance
            <input name="alcance" value={rascunho.alcance} onChange={(e) => setRascunho({ ...rascunho, alcance: e.target.value })} placeholder="Vazio = corpo a corpo" className={campoCheio} />
          </label>
          <div className="col-span-2 flex justify-end gap-2 pt-1">
            <button type="button" onClick={() => setNovo(false)} className="min-h-9 rounded border border-border px-3 text-sm text-foreground hover:bg-accent">
              Cancelar
            </button>
            <button type="submit" className="min-h-9 rounded bg-primary px-4 text-sm font-bold text-primary-foreground hover:opacity-90">
              Adicionar
            </button>
          </div>
        </form>
      )}

      {equipadas.length === 0 && !novo && (
        <p className="text-sm text-muted-foreground">{ficha.armas.length > 0 ? 'Nenhuma arma equipada.' : 'Nenhum ataque cadastrado.'}</p>
      )}
      {equipadas.length > 0 && visiveis.length === 0 && <p className="text-sm text-muted-foreground">Nenhum ataque corresponde ao filtro.</p>}

      <ul className="space-y-2">
        {visiveis.map(({ a, i }) => {
          const expandida = aberta === i
          const nome = nomeDoAtaque(ficha, a)
          // Com apelido, a tag diz qual arma do livro ele é.
          const tag = nome !== a.nome && <span className={`${TARJA} bg-black/60 text-white`}>{a.nome}</span>
          const armaUsada = itemDoAtaque(ficha, a)
          const tipoDoPacote = usaMunicao(a) ? tipoDeMunicao(a) : null
          const reserva = tipoDoPacote ? tirosDisponiveis(ficha.itens, tipoDoPacote) : 0
          const semPacote = tipoDoPacote !== null && reserva === 0
          const direto = pacoteDireto(a)
          const rajada = rajadaDoAtaque(ficha, a)
          const semBalasParaRajada = !!rajada && tirosNaArma(a) < rajada.balas
          const resumo = [
            danoDe(a) || '—',
            criticoDoAtaque(ficha, a) || '—',
            a.alcance || (ataqueADistancia(a) ? '—' : 'Corpo a corpo'),
            ...(direto ? [`${tirosDisponiveis(ficha.itens, direto)} no inventário`] : []),
          ].join(' · ')
          const botaoAtacar = (extra = '') => (
              <button
                type="button"
                onClick={() => atacar(a, i)}
                disabled={semTiro(a) || !podeEditar}
                title={semTiro(a) ? (direto ? `Sem ${direto.nome.toLowerCase()} no inventário` : 'Sem munição: recarregue (ação de movimento)') : `Rolar ataque (${periciaDoAtaque(a)}) e dano`}
                aria-label={`Atacar com ${nome}`}
                className={`flex min-h-10 items-center justify-center gap-2 rounded bg-primary text-sm font-bold text-primary-foreground hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${extra}`}
              >
                <IconeD20 size={18} />
                Atacar
              </button>
          )
          const botaoRajada = (extra = '') => rajada && (
              <button
                type="button"
                onClick={() => atacar(a, i, true)}
                disabled={semBalasParaRajada || !podeEditar}
                title={
                  semBalasParaRajada
                    ? `A rajada gasta ${rajada.balas} balas`
                    : `${rajada.penalidade ? '−1 dado no teste' : 'Sem penalidade (Compensador)'}, +${rajada.dados} ${rajada.dados > 1 ? 'dados' : 'dado'} de dano${rajada.balas ? `, gasta ${rajada.balas} balas` : ''}`
                }
                aria-label={`Atacar em rajada com ${nome}`}
                className={`min-h-10 rounded border border-primary bg-primary/15 text-sm font-bold text-foreground hover:bg-primary/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${extra}`}
              >
                Rajada
              </button>
          )
          const botaoRecarregar = (extra = '') => (
              <button
                type="button"
                onClick={() => recarregar(a, i)}
                disabled={semPacote || municaoAtual(a) >= capacidadeDe(a) || !podeEditar}
                title={
                  semPacote
                    ? `Sem ${tipoDoPacote.nome.toLowerCase()} no inventário`
                    : `Recarregar é uma ação de movimento${tipoDoPacote ? `; tira de ${tipoDoPacote.nome.toLowerCase()}` : ''}`
                }
                className={`min-h-10 rounded border border-primary text-sm font-bold text-foreground hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${extra}`}
              >
                {semPacote ? `Sem ${tipoDoPacote.nome.toLowerCase()}` : tipoDoPacote ? `Recarregar (${reserva})` : 'Recarregar'}
              </button>
          )
          const iconeDoAtaque = (
              <span className="shrink-0 text-primary [&>svg]:h-9 [&>svg]:w-9" aria-hidden="true">
                <Icone icone={iconeDaArmaPorNome(a.nome) ?? (periciaDoAtaque(a) === 'Pontaria' ? 'arma-de-fogo' : 'corpo-a-corpo')} />
              </span>
          )
          return (
            <li key={i} id={`ataque-${i}`} className="overflow-hidden rounded-lg border border-border bg-muted/20">
              {foco ? (
              <div className="space-y-2 p-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => alternar(i)}
                    aria-expanded={expandida}
                    className="flex min-h-10 min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {iconeDoAtaque}
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5">
                        <span className={nomeDoRitual}>{nome}</span>
                        <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${expandida ? 'rotate-180' : ''}`} aria-hidden="true" />
                      </span>
                      {tag && <span className="mt-1 flex">{tag}</span>}
                      <span className="block text-sm text-muted-foreground">{resumo}</span>
                    </span>
                  </button>
                  {botaoRajada('shrink-0 px-3')}
                  {botaoAtacar('shrink-0 px-4')}
                </div>
                {usaMunicao(a) && (
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-sm ${semTiro(a) ? 'text-red-400' : 'text-foreground'}`}>
                      <strong className="text-base tabular-nums">
                        {municaoAtual(a)}/{capacidadeDe(a)}
                      </strong>{' '}
                      balas
                    </span>
                    {botaoRecarregar('shrink-0 px-3')}
                  </div>
                )}
              </div>
              ) : (
                <>
                  <div className="flex items-start gap-2 border-b border-border bg-muted/40 p-3">
                    <button
                      type="button"
                      onClick={() => alternar(i)}
                      aria-expanded={expandida}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {iconeDoAtaque}
                      <span className="min-w-0">
                        <span className="flex items-center gap-1.5">
                          <span className={nomeDoRitual}>{nome}</span>
                          <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${expandida ? 'rotate-180' : ''}`} aria-hidden="true" />
                        </span>
                        <span className={`flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground ${tag ? 'mt-1' : ''}`}>
                          {tag}
                          {[a.tipo && nomeDoTipo(a), periciaComBonus(a)].filter(Boolean).join(' · ')}
                        </span>
                      </span>
                    </button>
                  </div>

                  <div className="space-y-3 p-3">
                    <dl className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      {[
                        { rotulo: 'Dano', valor: danoDe(a) || '—' },
                        { rotulo: 'Crítico', valor: criticoDoAtaque(ficha, a) || '—' },
                        { rotulo: 'Alcance', valor: a.alcance || (ataqueADistancia(a) ? '—' : 'Corpo a corpo') },
                        ...(usaMunicao(a) ? [{ rotulo: 'Munição', valor: `${municaoAtual(a)}/${capacidadeDe(a)}` }] : []),
                        ...(direto ? [{ rotulo: 'Munição', valor: String(tirosDisponiveis(ficha.itens, direto)) }] : []),
                      ].map((d) => (
                        <div key={d.rotulo} className="flex items-baseline gap-1.5">
                          <dt className="text-xs font-extrabold uppercase tracking-wider text-foreground dark:text-slate-100">{d.rotulo}</dt>
                          <dd className={`whitespace-nowrap text-sm font-bold first-letter:uppercase ${d.rotulo === 'Munição' && semTiro(a) ? 'text-red-400' : 'text-foreground dark:text-slate-100'}`}>{d.valor}</dd>
                        </div>
                      ))}
                    </dl>
                    <div className="grid auto-cols-fr grid-flow-col gap-2">
                      {botaoAtacar()}
                      {botaoRajada()}
                      {usaMunicao(a) && botaoRecarregar()}
                    </div>
                  </div>

                </>
              )}

              {/* Ataque sem dano (rede, por exemplo) não tem o que avisar. */}
              {a.dano.trim() !== '' && (semDano === i || !formulaValida(danoDe(a))) && (
                <p role="alert" className="px-3 pb-3 text-xs font-medium text-amber-700 dark:text-amber-400">
                  {formulaValida(danoDe(a)) ? 'O dano do crítico não foi rolado: passa de 50 dados.' : `O dano “${danoDe(a)}” não pode ser rolado. ${AJUDA_DA_FORMULA}`}
                </p>
              )}

              {expandida && editandoAtaque && !jogo && (
                <EditorDeAtaque
                  // A arma é escolhida pela posição no inventário: se ele muda, a edição recomeça.
                  key={ficha.itens.length}
                  ataque={a}
                  nomePadrao={nomePadraoDoAtaque(ficha, a)}
                  doLivro={ehDoLivro(a)}
                  armas={ficha.itens.flatMap((x, indice) =>
                    !x.tipo || x.tipo === 'Arma'
                      ? [{ indice, rotulo: x.modificacoes?.length ? `${nomeDoItem(x)} (${x.modificacoes.map((m) => m.nome).join(', ')})` : nomeDoItem(x) }]
                      : [],
                  )}
                  armaAtual={armaUsada ? ficha.itens.indexOf(armaUsada) : -1}
                  capacidade={ficha.regraMunicao ? capacidadeDe(a) : null}
                  onSalvar={(dados, arma, capacidade) => salvarAtaque(i, dados, arma, capacidade)}
                  onCancelar={() => setEditandoAtaque(false)}
                />
              )}

              {expandida && (!editandoAtaque || jogo) && (
                <>
                  <div className="space-y-4 border-t border-border p-3 text-[13px] leading-snug text-foreground dark:text-slate-100">
                    {/* No foco o cartão fechado não mostra tipo nem perícia: ficam aqui. */}
                    {foco && (
                      <div className="flex flex-wrap items-center gap-1.5">
                        {a.tipo && <span className={`${TARJA} bg-black/60 text-white`}>{nomeDoTipo(a)}</span>}
                        <span className={`${TARJA} ${COR_DA_PERICIA[periciaDoAtaque(a)] ?? 'bg-black/60 text-white'}`}>{periciaComBonus(a)}</span>
                      </div>
                    )}
                    <section>
                      <Etiqueta>Arma do inventário</Etiqueta>
                      <p>{armaUsada ? nomeDoItem(armaUsada) : 'Nenhuma'}</p>
                      {!!a.espacos && <p>Ocupa {a.espacos} esp.</p>}
                    </section>
                    <section>
                      <Etiqueta>Atributo somado ao dano</Etiqueta>
                      <p>{a.atributoDano ? ATRIBUTO_NOME[a.atributoDano] : 'Nenhum'}</p>
                    </section>
                    {!!armaUsada?.modificacoes?.length && (
                      <section>
                        <Etiqueta>Modificações</Etiqueta>
                        <ul className="space-y-1.5">
                          {armaUsada.modificacoes.map((m) => (
                            <li key={m.nome} className="rounded-md border border-border bg-muted/40 px-2.5 py-1.5">
                              <strong className="font-bold">{m.nome}</strong>
                              <span className="block">{m.efeito}</span>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>
                  {!jogo && (
                    <RodapeDoCartao
                      nome={nome}
                      onRemover={() => pedir({ titulo: `Remover o ataque ${nome}?`, confirmar: 'Remover', perigo: true, aoConfirmar: () => removeArma(i) })}
                      onEditar={() => setEditandoAtaque(true)}
                    />
                  )}
                </>
              )}
            </li>
          )
        })}
      </ul>
      {dialogo}
    </section>
  )
}

// ——— Inventário e carga ———

const CATEGORIAS: CategoriaItem[] = ['0', 'I', 'II', 'III', 'IV']
const CHAVE_LIMITE: Record<Exclude<CategoriaItem, '0'>, keyof LimiteItens> = { I: 'i', II: 'ii', III: 'iii', IV: 'iv' }

export function ItensSection({
  catalogoArmas = [],
  elementosDosItens = {},
}: {
  catalogoArmas?: ArmaCatalogo[]
  /** Elemento dos itens amaldiçoados, pelo nome em minúsculas. */
  elementosDosItens?: Record<string, string>
}) {
  const { pedir, dialogo } = useConfirmacao()
  const { ficha, update, podeEditar } = useFicha()
  const { mudar } = useDesfazer()
  const [catalogoAberto, setCatalogoAberto] = useState(false)
  const [manual, setManual] = useState(false)
  const [itemAberto, setItemAberto] = useState<number | null>(null)
  const [editandoItem, setEditandoItem] = useState<number | null>(null)
  /** Só o cartão aberto pode ter os dados em edição. */
  const [editandoDados, setEditandoDados] = useState(false)

  // Conjurar e atirar tiram itens da lista: o cartão aberto e a edição continuam no mesmo item.
  const [itensVistos, setItensVistos] = useState(ficha.itens)
  if (itensVistos !== ficha.itens) {
    const posicao = novaPosicao(itensVistos, ficha.itens, itemAberto)
    setItensVistos(ficha.itens)
    setItemAberto(posicao)
    setEditandoItem(novaPosicao(itensVistos, ficha.itens, editandoItem))
    if (posicao === null) setEditandoDados(false)
  }

  const carga = calcularCarga(ficha)
  /** Corpo a corpo, fogo ou disparo, pela arma do ataque ou pela de mesmo nome no catálogo. */
  const tipoDaArma = (nome: string, itemId?: string): IconeDeItem => {
    const arma = ficha.armas.find((a) => itemId && a.itemId === itemId) ?? ficha.armas.find((a) => a.nome === nome) ?? catalogoArmas.find((a) => a.nome === nome)
    if (/\b(arco|besta|balestra)\b/i.test(nome)) return 'arma-de-disparo'
    return arma && periciaDoAtaque({ ...arma, espacos: 0 }) === 'Pontaria' ? 'arma-de-fogo' : 'corpo-a-corpo'
  }

  const iconeDoItem = (item: EquipItem): IconeDeItem => {
    if (item.tipo === 'Arma') return tipoDaArma(item.nome, item.id)
    if (municaoDoItem(item.nome)) return 'municao'
    if (item.tipo === TIPO_PROTECAO || /prote[cç][aã]o|escudo/i.test(item.nome)) return 'protecao'
    const porGrupo: Record<string, IconeDeItem> = {
      Explosivos: 'explosivo',
      Medicamentos: 'medicamento',
      'Itens amaldiçoados': 'amaldicoado',
      'Itens paranormais': 'paranormal',
      'Itens operacionais': 'operacional',
      'Acessórios': 'acessorio',
    }
    return porGrupo[item.tipo ?? ''] ?? 'geral'
  }

  /** No cartão, o desenho do próprio item; a barra de carga mostra só o tipo (iconeDoItem). */
  const iconeDoCartao = (item: EquipItem): IconeDeItem =>
    (item.tipo === 'Arma' ? iconeDaArmaPorNome(item.nome) : iconeDoEquipamentoPorNome(item.nome)) ?? iconeDoItem(item)

  /** Componente ou catalisador com elemento escolhido: tem desenho próprio do elemento. */
  const temCena = (nome: string): boolean => {
    const lido = lerComponente(nome)
    return !!lido?.elemento && (lido.tipo === 'componente' || lido.tipo === 'catalisador')
  }

  // Na ordem da conta da carga: ataques antigos que ainda pesam e depois o inventário.
  const ocupantes: Ocupante[] = [
    ...ficha.armas.filter((a) => a.espacos > 0).map((a) => ({ nome: a.nome, icone: tipoDaArma(a.nome, a.itemId), espacos: a.espacos })),
    ...ficha.itens.map((i) => ({ nome: nomeDoItem(i), icone: iconeDoItem(i), espacos: espacosDoItem(i) })).filter((o) => o.espacos > 0),
  ]
  // Limites e crédito vêm da patente, que vem do prestígio (Tabela 3.1); não são editados à mão.
  const patente = patenteDaFicha(ficha.prestigio)
  const automatica = ficha.patenteAutomatica !== false
  const { editando } = useEdicao()

  // Armas salvas antes de guardar a categoria são reconhecidas pelo nome no catálogo.
  const categoriasDasArmas = ficha.armas.map(
    (a) => a.categoria ?? catalogoArmas.find((c) => c.nome.toLowerCase() === a.nome.toLowerCase())?.categoria ?? '0',
  )

  /** Quantos itens e armas de cada categoria (I a IV) o agente carrega. Categoria 0 não tem limite. */
  const contagem = (['I', 'II', 'III', 'IV'] as const).map((cat) => ({
    cat,
    usados: ficha.itens.filter((i) => categoriaEfetiva(i) === cat).length + categoriasDasArmas.filter((c, idx) => c === cat && ficha.armas[idx].espacos > 0).length,
    limite: patente.itens[CHAVE_LIMITE[cat]],
  }))

  const jaTemVestimenta = (nome: string) => vestimentaRepetida(ficha.itens.map((x) => x.nome), nome)

  function addItem(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form = e.currentTarget
    const fd = new FormData(form)
    const item: EquipItem = {
      nome: fd.get('nome')?.toString() ?? '',
      descricao: fd.get('descricao')?.toString() ?? '',
      espacos: Number(fd.get('espacos') ?? 1) || 0,
      categoria: (fd.get('categoria')?.toString() ?? '0') as CategoriaItem,
    }
    if (!item.nome) return
    if (jaTemVestimenta(item.nome)) {
      const campo = form.elements.namedItem('nome') as HTMLInputElement
      campo.setCustomValidity('Já existe uma vestimenta para essa perícia')
      campo.reportValidity()
      campo.addEventListener('input', () => campo.setCustomValidity(''), { once: true })
      return
    }
    update({ itens: [...ficha.itens, item] })
    form.reset()
    setManual(false)
  }

  function addDoCatalogo(i: ItemCatalogo) {
    const item: EquipItem = {
      // O elemento é escolhido no catálogo, ao adicionar.
      nome: lerComponente(i.nome) && i.elemento ? comElemento(i.nome, i.elemento as ElementoDeComponente) : i.nome,
      descricao: i.descricao,
      espacos: i.espacos ?? 1,
      categoria: (CATEGORIAS as string[]).includes(i.categoria ?? '') ? (i.categoria as CategoriaItem) : '0',
      ...(i.arma ? { tipo: 'Arma', id: novoId() } : i.tipo ? { tipo: i.tipo } : {}),
      ...(i.defesa ? { defesa: i.defesa } : {}),
    }
    const itens = [...ficha.itens, item]
    if (!i.arma) {
      update({ itens })
      return
    }
    // Arma entra no inventário e ganha um ataque em Combate; depois cada um é removido por si.
    update({ itens, armas: [...ficha.armas, novoAtaque(i.arma, item.id)] })
  }

  function novoAtaque(arma: ArmaCatalogo, itemId?: string): ArmaFichaItem {
    const iguais = ficha.armas.filter((a) => a.nome === arma.nome || a.nome.startsWith(`${arma.nome} (`)).length
    const capacidade = arma.capacidade ?? capacidadeSugerida(arma.nome)
    const { categoria: _categoria, ...ataque } = arma
    return {
      ...ataque,
      nome: iguais > 0 ? `${arma.nome} (${iguais + 1})` : arma.nome,
      itemId,
      espacos: 0,
      ...(capacidade !== null ? { capacidade } : {}),
    }
  }

  /** Marcar uma arma sem ataque (nunca criado ou apagado) cria o ataque pelo catálogo. */
  function equipar(i: number, equipado: boolean, modelo: ArmaCatalogo | undefined) {
    const id = ficha.itens[i].id ?? novoId()
    const itens = ficha.itens.map((x, idx) => (idx === i ? { ...x, id, equipado } : x))
    update({ itens, ...(equipado && modelo ? { armas: [...ficha.armas, { ...novoAtaque(modelo, id), municao: ficha.itens[i].municao }] } : {}) })
  }

  /** Fichas antigas guardavam a arma só como ataque, com peso. Passa essas armas para o inventário. */
  function moverArmasAntigas() {
    const novos: EquipItem[] = []
    const armas = ficha.armas.map((a, idx) => {
      if (a.espacos <= 0) return a
      const id = novoId()
      novos.push({ id, nome: a.nome, descricao: '', espacos: a.espacos, categoria: categoriasDasArmas[idx], tipo: 'Arma' })
      return { ...a, itemId: id, espacos: 0 }
    })
    update({ itens: [...ficha.itens, ...novos], armas })
  }

  /** Sem a contagem de munição, o pacote dura cenas: gasta uma e some quando acabar. */
  function gastarCena(i: number, restam: number) {
    if (restam <= 1) return removeItem(i)
    mudar(`${nomeDoItem(ficha.itens[i])}: −1 uso`, { itens: ficha.itens.map((x, idx) => (idx === i ? { ...x, cenas: restam - 1 } : x)) })
  }

  /** Vale para a pilha toda, para os pacotes iguais continuarem juntos. */
  function salvarDados(pilha: number[], dados: DadosEditados) {
    update({ itens: ficha.itens.map((x, idx) => (pilha.includes(idx) ? { ...x, ...dados } : x)) })
    setEditandoDados(false)
  }

  function removeItem(i: number) {
    setItemAberto(null)
    const item = ficha.itens[i]
    const itens = ficha.itens.filter((_, idx) => idx !== i)
    // Os ataques da arma saem junto. Ataque antigo, ligado só pelo nome, fica se sobrar outra arma igual.
    const armas = ficha.armas.filter(
      (a) => itemDoAtaque(ficha, a) !== item || (a.itemId === undefined && itemDoAtaque({ itens }, a) !== undefined),
    )
    mudar(`Removeu ${nomeDoItem(item)}`, { itens, ...(armas.length < ficha.armas.length ? { armas } : {}) })
  }

  return (
    <div className="space-y-4">
      <section className="space-y-3 rounded-lg border border-border bg-muted/20 p-3" aria-label="Carga, patente e limites">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="flex items-baseline justify-between gap-2 text-xs font-extrabold uppercase tracking-wider text-foreground dark:text-slate-100">
              Carga
              <span className="text-sm font-bold normal-case tracking-normal tabular-nums">
                <span className={carga.situacao === 'normal' ? '' : carga.situacao === 'excedido' ? 'text-red-400' : 'text-amber-400'}>{carga.usados}</span> / {carga.limite} espaços
              </span>
            </p>
            <EspacosDeCarga ocupantes={ocupantes} usados={carga.usados} limite={carga.limite} />
          </div>
        </div>
        {carga.bonus > 0 && <p className="text-xs text-emerald-700 dark:text-emerald-400">Inclui +{carga.bonus} da mochila militar.</p>}
        {carga.situacao === 'sobrecarregado' && (
          <p role="status" className="text-xs text-amber-400">
            Sobrecarregado: −5 em Defesa e nas perícias com penalidade de carga, e −3 m de deslocamento.
          </p>
        )}
        {carga.situacao === 'excedido' && (
          <p role="status" className="text-xs text-red-400">
            Acima do máximo ({carga.maximo} espaços): o personagem não consegue carregar tudo isso.
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-xs font-extrabold uppercase tracking-wider text-foreground dark:text-slate-100">Patente</p>
            <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            {!automatica && editando ? (
              <select
                value={patente.nome}
                // A patente escolhida é guardada como o prestígio mínimo dela.
                onChange={(e) => update({ prestigio: PATENTES.find((p) => p.nome === e.target.value)?.prestigio ?? 0 })}
                aria-label="Patente"
                className={`${campo} text-sm font-bold`}
              >
                {PATENTES.map((p) => (
                  <option key={p.nome} value={p.nome}>{p.nome}</option>
                ))}
              </select>
            ) : (
              <p className="text-sm font-bold text-foreground dark:text-slate-100" title={automatica ? 'Patente' : 'Ligue o lápis para alterar'}>{patente.nome}</p>
            )}
            <p className="text-xs text-foreground dark:text-slate-100">
              Crédito <strong>{patente.credito}</strong>
            </p>
            </div>
          </div>
          {automatica && (
            <label className="flex items-center gap-2 text-xs text-foreground dark:text-slate-100">
              Prestígio
              <CampoComRascunho
                valor={ficha.prestigio}
                ler={lerInteiro(0, 99999)}
                onMudar={(prestigio) => update({ prestigio })}
                readOnly={!podeEditar}
                rotulo="Pontos de prestígio"
                className={`${campo} w-20 text-center`}
              />
            </label>
          )}
        </div>

        <dl className="grid grid-cols-4 gap-2 text-center" aria-label="Itens por categoria: usados e limite">
          {contagem.map(({ cat, usados, limite }) => (
            <div key={cat} className={`rounded-md border py-1 ${usados > limite ? 'border-red-500/60 bg-red-500/10' : 'border-border bg-muted/40'}`}>
              <dt className="text-xs font-extrabold uppercase tracking-wider text-foreground dark:text-slate-100">Cat. {cat}</dt>
              <dd className={`text-sm font-bold tabular-nums ${usados > limite ? 'text-red-400' : 'text-foreground dark:text-slate-100'}`}>
                {usados}/{limite}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-label="Itens">
        <div className="mb-3 flex items-center justify-between gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider text-foreground dark:text-slate-100">
            Itens <span className="tabular-nums">({ficha.itens.length})</span>
          </p>
          {podeEditar && <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setManual((v) => !v)}
              aria-expanded={manual}
              className="min-h-10 rounded px-3 text-sm font-semibold text-muted-foreground hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Criar item
            </button>
            <button
              type="button"
              onClick={() => setCatalogoAberto(true)}
              className="flex min-h-10 items-center gap-2 rounded border border-primary px-3 text-sm font-semibold text-foreground hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <GiKnapsack className="h-6 w-6 text-primary" aria-hidden="true" />
              Catálogo
            </button>
          </div>}
        </div>

        {manual && (
          <form onSubmit={addItem} className={`${adicionar} mb-3 grid grid-cols-2 gap-2`}>
            <input name="nome" placeholder="Nome do item" aria-label="Nome do item" required autoFocus className={`${campo} col-span-2 min-h-9`} />
            <input name="descricao" placeholder="Descrição (opcional)" aria-label="Descrição" className={`${campo} col-span-2 min-h-9`} />
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Categoria
              <select name="categoria" defaultValue="0" className={`${campo} min-h-9 flex-1`}>
                {CATEGORIAS.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-xs text-muted-foreground">
              Espaços
              <input name="espacos" type="number" step="0.5" min={0} defaultValue={1} className={`${campo} min-h-9 w-full min-w-0`} />
            </label>
            <button type="submit" className="col-span-2 min-h-9 rounded bg-muted text-xs font-semibold text-foreground hover:bg-accent">
              Adicionar item
            </button>
          </form>
        )}

        {ficha.armas.some((a) => a.espacos > 0) && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-foreground">
            <span>Há armas salvas só como ataque. Elas já contam na carga, mas não estão no inventário.</span>
            <button type="button" onClick={moverArmasAntigas} disabled={!podeEditar} className="min-h-8 max-sm:min-h-11 rounded border border-border px-2 py-1 font-semibold hover:bg-accent disabled:opacity-40">
              Passar para o inventário
            </button>
          </div>
        )}
        {ficha.itens.length === 0 && (
          <p className="rounded-lg border border-dashed border-border py-6 text-center text-sm text-muted-foreground">Nenhum item no inventário.</p>
        )}
        <ul className="space-y-2">
          {empilharItens(ficha.itens, ficha.regraMunicao).map((pilha) => {
            // Na pilha de munição, as ações valem para o pacote mais vazio (o primeiro).
            const i = pilha[0]
            const item = ficha.itens[i]
            const quantidade = pilha.length
            // Pacote comprado depois entra na pilha sem apelido.
            const apelido = pilha.map((idx) => ficha.itens[idx].apelido).find(Boolean)
            const nome = nomeDoItem({ nome: item.nome, apelido })
            const expandido = itemAberto === i
            const municao = municaoDoItem(item.nome)
            // Pacote de munição: ataques com a contagem ligada; cenas (ou disparo) sem ela.
            const cheio = municao ? (ficha.regraMunicao ? municao.tiros : (municao.duracao?.quantidade ?? 0)) : 0
            const total = cheio * quantidade
            const restante = municao ? pilha.reduce((soma, idx) => soma + restanteDoPacote(ficha.itens[idx], municao, ficha.regraMunicao), 0) : 0
            const espacos = pilha.reduce((soma, idx) => soma + espacosDoItem(ficha.itens[idx]), 0)
            const unidade = ficha.regraMunicao
              ? ({ Flechas: 'flecha', Foguete: 'foguete', Combustível: 'carga' }[municao?.nome ?? ''] ?? 'bala')
              : (municao?.duracao?.unidade ?? '')
            const temAtaque = ficha.armas.some((a) => itemDoAtaque(ficha, a) === item)
            const semAtaque = item.tipo === 'Arma' && !temAtaque
            const modelo = semAtaque ? catalogoArmas.find((c) => c.nome.toLowerCase() === item.nome.toLowerCase()) : undefined
            const podeEquipar = item.tipo === 'Arma' || item.tipo === TIPO_PROTECAO || temAtaque
            const equipado = item.equipado !== false && !semAtaque
            const elemento = lerComponente(item.nome)?.elemento ?? elementosDosItens[item.nome.trim().toLowerCase()]
            return (
              <li key={i} className="overflow-hidden rounded-lg border border-border bg-muted/20">
                <CabecalhoHabilidade
                  simples
                  // Item de um elemento pega a cor dele, como rituais e poderes paranormais.
                  elemento={elemento}
                  marcas={[item.tipo, `Cat. ${categoriaEfetiva(item)}`].filter((m): m is string => Boolean(m))}
                  // Com apelido, a tag diz qual item do livro ele é.
                  extras={apelido && <span className={`${TARJA} bg-black/60 text-white`}>{item.nome}</span>}
                  acoes={
                    <div className="flex shrink-0 items-center gap-0.5 self-start">
                      {podeEquipar && (
                        <button
                          type="button"
                          aria-pressed={equipado}
                          disabled={(semAtaque && !modelo) || !podeEditar}
                          onClick={() => equipar(i, !equipado, modelo)}
                          title={semAtaque && !modelo ? 'Arma fora do catálogo: crie o ataque pelo botão Novo, no Combate.' : equipado ? 'Desequipar' : 'Equipar'}
                          className={`mr-1 flex h-8 items-center gap-1 rounded-full max-sm:h-11 border px-2.5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 ${
                            equipado ? 'border-primary bg-primary/10 text-primary-forte' : 'border-border text-muted-foreground hover:bg-accent hover:text-foreground'
                          }`}
                        >
                          {equipado && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                          {equipado ? 'Equipado' : 'Equipar'}
                        </button>
                      )}
                    </div>
                  }
                >
                  <button
                    type="button"
                    onClick={() => {
                      setItemAberto(expandido ? null : i)
                      setEditandoDados(false)
                    }}
                    aria-expanded={expandido}
                    className="flex items-center gap-1.5 text-left max-sm:min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {(item.tipo === 'Arma' || iconeDoEquipamentoPorNome(item.nome) || item.tipo === TIPO_PROTECAO) && (
                      <span
                        // Componentes e catalisadores são desenhos detalhados: maiores, para os detalhes aparecerem. Com elemento, herdam a cor do cabeçalho.
                        className={`shrink-0 ${temCena(item.nome) ? '[&>svg]:h-12 [&>svg]:w-12' : '[&>svg]:h-8 [&>svg]:w-8'} ${elemento ? '' : 'text-primary'}`}
                        aria-hidden="true"
                      >
                        <Icone icone={iconeDoCartao(item)} />
                      </span>
                    )}
                    <span className={nomeDoRitual}>
                      {nome}
                      {quantidade > 1 && ` ×${quantidade}`}
                    </span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${expandido ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                </CabecalhoHabilidade>

                {!!item.modificacoes?.length && !expandido && (
                  <div className="flex flex-wrap gap-1.5 p-3">
                    {item.modificacoes.map((m) => (
                      <span key={m.nome} className={`rounded-md border px-2 py-1 text-xs font-semibold ${m.maldicao ? 'border-purple-500/50 bg-purple-500/15 text-purple-600 dark:text-purple-300' : 'border-border bg-muted/40 text-foreground dark:text-slate-100'}`}>
                        {m.nome}
                      </span>
                    ))}
                  </div>
                )}

                {municao && (
                  <div className="flex items-center gap-3 p-3 text-xs font-semibold text-foreground dark:text-slate-100">
                    {ficha.regraMunicao || municao.duracao ? (
                      <>
                        <span className="shrink-0 tabular-nums">
                          {restante}/{total} {unidade}
                          {total > 1 ? 's' : ''}
                        </span>
                        <Cartuchos tipo={municao.nome} restantes={restante} total={total} />
                        {!ficha.regraMunicao && municao.duracao && (
                          <button type="button" onClick={() => gastarCena(i, restanteDoPacote(item, municao, false))} disabled={!podeEditar} className="min-h-8 shrink-0 rounded border border-primary px-2 hover:bg-primary/10 disabled:opacity-40">
                            Gastar {municao.duracao.unidade}
                          </button>
                        )}
                      </>
                    ) : (
                      <span>Dura a missão</span>
                    )}
                  </div>
                )}

                {expandido && editandoDados && (
                  <DadosDoItem
                    item={{ ...item, apelido }}
                    recusarNome={(nome) =>
                      vestimentaRepetida(
                        ficha.itens.filter((_, idx) => !pilha.includes(idx)).map((x) => x.nome),
                        nome,
                      )
                        ? 'Já existe uma vestimenta para essa perícia'
                        : null
                    }
                    onSalvar={(dados) => salvarDados(pilha, dados)}
                    onCancelar={() => setEditandoDados(false)}
                  />
                )}

                {expandido && !editandoDados && (
                  <div className="space-y-3 border-t border-border p-3 text-[13px] leading-relaxed text-foreground dark:text-slate-100">
                    <section>
                      <Etiqueta>Espaços</Etiqueta>
                      {espacos > 0 ? (
                        // Um ícone por espaço, como na barra de carga; meio espaço mostra meio ícone.
                        <p className="flex flex-wrap gap-1 text-primary" role="img" aria-label={`${espacos} espaços`}>
                          {Array.from({ length: Math.ceil(espacos) }, (_, n) => (
                            <span key={n} style={espacos - n < 1 ? { clipPath: `inset(0 ${(1 - (espacos - n)) * 100}% 0 0)` } : undefined}>
                              <Icone icone={iconeDoCartao(item)} />
                            </span>
                          ))}
                        </p>
                      ) : (
                        <p>Não ocupa espaço.</p>
                      )}
                    </section>
                    {item.descricao && (
                      <section>
                        <Etiqueta>Descrição</Etiqueta>
                        <p className="whitespace-pre-line">{item.descricao}</p>
                      </section>
                    )}
                    {!!item.modificacoes?.length && (
                      <section>
                        <Etiqueta>Modificações</Etiqueta>
                        <ul className="space-y-1.5">
                          {item.modificacoes.map((m) => (
                            <li key={m.nome} className="rounded-md border border-border bg-muted/40 px-2.5 py-1.5 leading-snug">
                              <strong className="block">{m.nome}</strong>
                              {m.efeito}
                            </li>
                          ))}
                        </ul>
                      </section>
                    )}
                  </div>
                )}
                {expandido && !editandoDados && (
                  <RodapeDoCartao
                    nome={nome}
                    remover={quantidade > 1 ? 'Remover um pacote' : 'Remover'}
                    onRemover={() =>
                      pedir({
                        titulo: quantidade > 1 ? `Remover um pacote de ${nome}?` : `Remover ${nome}?`,
                        confirmar: 'Remover',
                        perigo: true,
                        aoConfirmar: () => removeItem(i),
                      })
                    }
                    onEditar={() => setEditandoDados(true)}
                  >
                    <button
                      type="button"
                      onClick={() => setEditandoItem(i)}
                      aria-label={`Modificações de ${nome}`}
                      className={`${botaoDoRodape} border-border text-foreground hover:bg-accent`}
                    >
                      <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                      Modificações
                    </button>
                  </RodapeDoCartao>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {/* Crédito exigido pela licença dos desenhos das armas. */}
      <p className="text-center text-xs text-muted-foreground">
        Ícones:{' '}
        <a href="https://game-icons.net" target="_blank" rel="noreferrer" className="underline">
          game-icons.net
        </a>{' '}
        (Lorc, Delapouite e colaboradores), CC BY 3.0
      </p>

      {editandoItem !== null && ficha.itens[editandoItem] && (
        <EditorDeItem
          item={ficha.itens[editandoItem]}
          onMudar={(novo) => update({ itens: ficha.itens.map((x, idx) => (idx === editandoItem ? novo : x)) })}
          onFechar={() => setEditandoItem(null)}
        />
      )}

      {catalogoAberto && (
        <SeletorCatalogo
          titulo="Catálogo de itens"
          grade
          carregar={catalogoItens}
          filtro={() => true}
          grupo={(i) => i.tipo ?? 'geral'}
          jaTem={() => false}
          // Um item de qualquer elemento (ou um kit de qualquer perícia) conta como o mesmo item do catálogo.
          quantidade={(i) => ficha.itens.filter((x) => (lerComponente(x.nome)?.noCatalogo ?? lerItemDePericia(x.nome)?.noCatalogo ?? x.nome) === i.nome).length}
          indisponivel={jaTemVestimenta}
          onEscolher={addDoCatalogo}
          onFechar={() => setCatalogoAberto(false)}
          indicador={
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-live="polite">
              <div className="min-w-40 flex-1">
                <p className="mb-1 flex justify-between text-xs text-foreground dark:text-slate-100">
                  <span className="font-semibold uppercase tracking-wider">Carga</span>
                  <span className={`font-bold tabular-nums ${carga.situacao === 'normal' ? 'text-foreground' : carga.situacao === 'excedido' ? 'text-red-400' : 'text-amber-400'}`}>
                    {carga.usados} / {carga.limite} espaços
                  </span>
                </p>
                <EspacosDeCarga ocupantes={ocupantes} usados={carga.usados} limite={carga.limite} />
              </div>
              <dl className="flex gap-1.5" aria-label={`Limite de itens por categoria (${patente.nome})`}>
                {contagem.map(({ cat, usados, limite }) => (
                  <div key={cat} className={`rounded-md border px-2 py-1 text-center ${usados > limite ? 'border-destructive text-destructive' : 'border-border'}`}>
                    <dt className="text-xs font-semibold text-foreground dark:text-slate-100">Cat. {cat}</dt>
                    <dd className="text-xs font-bold tabular-nums">{usados}/{limite}</dd>
                  </div>
                ))}
              </dl>
            </div>
          }
        />
      )}
      {dialogo}
    </div>
  )
}

import { useState, type FormEvent } from 'react'
import { db } from '../../db/db'
import { novoId, PES, POSICOES, type Atleta, type Id, type PeDominante, type Posicao } from '../../domain/types'
import { reduzirImagem } from '../../ui/imagem'
import { Avatar } from '../../ui/Avatar'
import { Botao, Campo, Entrada, Selecao } from '../../ui/ui'

export function AtletaForm({
  categoriaId,
  atleta,
  aoSalvar,
}: {
  categoriaId: Id
  atleta?: Atleta
  aoSalvar: (atleta: Atleta) => void
}) {
  const [nome, setNome] = useState(atleta?.nome ?? '')
  const [apelido, setApelido] = useState(atleta?.apelido ?? '')
  const [numero, setNumero] = useState(atleta?.numero?.toString() ?? '')
  const [posicao, setPosicao] = useState<Posicao | ''>(atleta?.posicaoPreferida ?? '')
  const [pe, setPe] = useState<PeDominante | ''>(atleta?.peDominante ?? '')
  const [nascimento, setNascimento] = useState(atleta?.nascimento ?? '')
  const [foto, setFoto] = useState<Blob | undefined>(atleta?.foto)
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)

  async function escolherFoto(arquivo?: File) {
    if (!arquivo) return
    try {
      setFoto(await reduzirImagem(arquivo))
      setErro('')
    } catch {
      setErro('Não consegui abrir essa imagem. Tente outra foto.')
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!nome.trim()) return
    const num = numero.trim() === '' ? undefined : Number(numero)
    if (num !== undefined) {
      const repetida = await db.atletas
        .where('categoriaId')
        .equals(categoriaId)
        .filter((a) => a.ativa && a.numero === num && a.id !== atleta?.id)
        .first()
      if (repetida) {
        setErro(`O número ${num} já é da ${repetida.apelido || repetida.nome}.`)
        return
      }
    }
    const dados: Atleta = {
      id: atleta?.id ?? novoId(),
      categoriaId,
      nome: nome.trim(),
      apelido: apelido.trim() || undefined,
      numero: num,
      posicaoPreferida: posicao || undefined,
      peDominante: pe || undefined,
      nascimento: nascimento || undefined,
      foto,
      ativa: atleta?.ativa ?? true,
    }
    setSalvando(true)
    try {
      await db.atletas.put(dados)
      aoSalvar(dados)
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <div className="flex items-center gap-4">
        <Avatar atleta={{ foto, numero: numero ? Number(numero) : undefined, nome: nome || '?' }} tamanho={72} />
        <div className="flex flex-col gap-1">
          <label className="cursor-pointer text-sm font-semibold text-time">
            {foto ? 'Trocar foto' : 'Adicionar foto'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => void escolherFoto(e.target.files?.[0])}
            />
          </label>
          {foto && (
            <button type="button" className="text-left text-sm text-slate-500" onClick={() => setFoto(undefined)}>
              Remover foto
            </button>
          )}
        </div>
      </div>
      <Campo rotulo="Nome">
        <Entrada value={nome} onChange={(e) => setNome(e.target.value)} required autoFocus={!atleta} />
      </Campo>
      <div className="grid grid-cols-3 gap-3">
        <div className="col-span-2">
          <Campo rotulo="Apelido">
            <Entrada value={apelido} onChange={(e) => setApelido(e.target.value)} placeholder="Opcional" />
          </Campo>
        </div>
        <Campo rotulo="Número">
          <Entrada
            value={numero}
            onChange={(e) => setNumero(e.target.value)}
            type="number"
            min={0}
            max={99}
            inputMode="numeric"
          />
        </Campo>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Posição">
          <Selecao value={posicao} onChange={(e) => setPosicao(e.target.value as Posicao | '')}>
            <option value="">—</option>
            {Object.entries(POSICOES).map(([v, r]) => (
              <option key={v} value={v}>
                {r}
              </option>
            ))}
          </Selecao>
        </Campo>
        <Campo rotulo="Pé dominante">
          <Selecao value={pe} onChange={(e) => setPe(e.target.value as PeDominante | '')}>
            <option value="">—</option>
            {Object.entries(PES).map(([v, r]) => (
              <option key={v} value={v}>
                {r}
              </option>
            ))}
          </Selecao>
        </Campo>
      </div>
      <Campo rotulo="Data de nascimento">
        <Entrada type="date" value={nascimento} onChange={(e) => setNascimento(e.target.value)} />
      </Campo>
      {erro && <p className="text-sm text-red-700">{erro}</p>}
      <Botao type="submit" className="w-full" disabled={salvando || !nome.trim()}>
        {atleta ? 'Salvar' : 'Adicionar atleta'}
      </Botao>
    </form>
  )
}

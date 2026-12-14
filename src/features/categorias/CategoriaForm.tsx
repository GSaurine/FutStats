import { useState, type FormEvent } from 'react'
import { db } from '../../db/db'
import { criarCategoria } from '../../db/categorias'
import type { Categoria } from '../../domain/types'
import { Botao, Campo, Entrada } from '../../ui/ui'

export function CategoriaForm({ categoria, aoSalvar }: { categoria?: Categoria; aoSalvar: () => void }) {
  const [nome, setNome] = useState(categoria?.nome ?? '')
  const [temporada, setTemporada] = useState(() => categoria?.temporada ?? String(new Date().getFullYear()))
  const [duracao, setDuracao] = useState(String(categoria?.duracaoPadraoMin ?? 90))
  const [salvando, setSalvando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const dados = { nome: nome.trim(), temporada: temporada.trim(), duracaoPadraoMin: Number(duracao) || 90 }
    if (!dados.nome) return
    setSalvando(true)
    try {
      if (categoria) await db.categorias.update(categoria.id, dados)
      else await criarCategoria(dados)
      aoSalvar()
    } finally {
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-3">
      <Campo rotulo="Nome da categoria">
        <Entrada value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Ex.: Sub-17" required autoFocus />
      </Campo>
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Temporada">
          <Entrada value={temporada} onChange={(e) => setTemporada(e.target.value)} inputMode="numeric" />
        </Campo>
        <Campo rotulo="Duração do jogo (min)">
          <Entrada
            value={duracao}
            onChange={(e) => setDuracao(e.target.value)}
            type="number"
            min={1}
            max={200}
            inputMode="numeric"
          />
        </Campo>
      </div>
      <Botao type="submit" className="w-full" disabled={salvando || !nome.trim()}>
        {categoria ? 'Salvar' : 'Criar categoria'}
      </Botao>
    </form>
  )
}

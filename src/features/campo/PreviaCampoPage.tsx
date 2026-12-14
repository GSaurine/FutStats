import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { participacoesDoUltimoJogo } from '../../db/campo'
import { disposicaoInicial, type NoCampo } from '../../domain/campo'
import { useCategoriaAtiva } from '../../app/useCategoriaAtiva'
import { Botao, Titulo, Vazio } from '../../ui/ui'
import { CampoLivre } from './CampoLivre'

/**
 * Prévia do campo livre, para testar o arrastar antes do lançamento de jogos (fase 3).
 * Nada aqui é salvo.
 */
export default function PreviaCampoPage() {
  const categoria = useCategoriaAtiva()
  const dados = useLiveQuery(async () => {
    if (!categoria) return null
    const [elenco, config, ultimo] = await Promise.all([
      db.atletas.where('categoriaId').equals(categoria.id).filter((a) => a.ativa).sortBy('numero'),
      db.configuracao.get('app'),
      participacoesDoUltimoJogo(categoria.id),
    ])
    return { elenco, cor: config?.corPrimaria, ultimo }
  }, [categoria?.id])
  // a disposição editada vale só para a categoria em que foi feita
  const [editado, setEditado] = useState<{ categoriaId: string; noCampo: NoCampo[] } | null>(null)

  if (!categoria || !dados) return null
  const setNoCampo = (noCampo: NoCampo[]) => setEditado({ categoriaId: categoria.id, noCampo })
  const noCampo = editado?.categoriaId === categoria.id ? editado.noCampo : null
  const disposicao = noCampo ?? disposicaoInicial(dados.elenco.map((a) => a.id), dados.ultimo)

  return (
    <>
      <Link to="/jogos" className="text-sm font-semibold text-time">
        ← Jogos
      </Link>
      <Titulo acao={disposicao.length > 0 && <Botao variante="secundario" onClick={() => setNoCampo([])}>Limpar</Botao>}>
        Campo
      </Titulo>
      {dados.elenco.length === 0 ? (
        <Vazio>Cadastre atletas no Elenco para montar o time no campo.</Vazio>
      ) : (
        <>
          <CampoLivre relacionadas={dados.elenco} noCampo={disposicao} aoMudar={setNoCampo} cor={dados.cor} />
          <p className="mt-3 text-center text-xs text-slate-500">
            Prévia: aqui nada é salvo. No lançamento do jogo, o campo começa como estava no último jogo.
          </p>
        </>
      )}
    </>
  )
}

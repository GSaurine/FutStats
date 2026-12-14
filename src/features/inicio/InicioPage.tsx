import { Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../../db/db'
import { useCategoriaAtiva } from '../../app/useCategoriaAtiva'
import { Cartao } from '../../ui/ui'
import { precisaDeBackup } from '../ajustes/lembreteBackup'
import { resultado } from '../../domain/jogo'
import { COR_RESULTADO, dataCurta } from '../jogos/formato'

export default function InicioPage() {
  const categoria = useCategoriaAtiva()
  const dados = useLiveQuery(async () => {
    if (!categoria) return null
    const [atletas, concluidos, config] = await Promise.all([
      db.atletas.where('categoriaId').equals(categoria.id).filter((a) => a.ativa).count(),
      db.jogos.where('[categoriaId+data]').between([categoria.id, ''], [categoria.id, '\uffff']).reverse().filter((j) => !j.rascunho).toArray(),
      db.configuracao.get('app'),
    ])
    const totalJogos = await db.jogos.count()
    return { atletas, jogos: concluidos.length, ultimo: concluidos[0], lembrarBackup: precisaDeBackup(config?.ultimoBackupEm, totalJogos) }
  }, [categoria?.id])

  if (!categoria || !dados) return null

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm text-slate-500">Temporada {categoria.temporada}</p>
        <h1 className="text-2xl font-bold">{categoria.nome}</h1>
      </div>

      {dados.lembrarBackup && (
        <Link to="/ajustes" className="block rounded-2xl bg-amber-50 p-4 text-sm text-amber-900 ring-1 ring-amber-200">
          <strong>Faça um backup.</strong> Os dados ficam só neste celular. Toque aqui para salvar uma cópia.
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Link to="/elenco">
          <Cartao className="text-center">
            <p className="text-3xl font-black text-time">{dados.atletas}</p>
            <p className="text-sm text-slate-500">atletas no elenco</p>
          </Cartao>
        </Link>
        <Link to="/jogos">
          <Cartao className="text-center">
            <p className="text-3xl font-black text-time">{dados.jogos}</p>
            <p className="text-sm text-slate-500">jogos lançados</p>
          </Cartao>
        </Link>
      </div>

      {dados.ultimo && (
        <Link to={`/jogos/${dados.ultimo.id}`} className="block">
          <Cartao className="flex items-center gap-3">
            <span className={`flex h-9 w-9 items-center justify-center rounded-lg font-bold ${COR_RESULTADO[resultado(dados.ultimo)]}`}>
              {resultado(dados.ultimo)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-slate-500">Último jogo · {dataCurta(dados.ultimo.data)}</p>
              <p className="truncate font-semibold">{dados.ultimo.adversario}</p>
            </div>
            <span className="text-xl font-black tabular-nums">
              {dados.ultimo.golsPro} × {dados.ultimo.golsContra}
            </span>
          </Cartao>
        </Link>
      )}

      {dados.atletas === 0 && (
        <Cartao>
          <p className="font-semibold">Próximo passo</p>
          <p className="mt-1 text-sm text-slate-600">
            Cadastre as atletas do {categoria.nome} na aba{' '}
            <Link to="/elenco" className="font-semibold text-time underline">
              Elenco
            </Link>
            .
          </p>
        </Cartao>
      )}
    </div>
  )
}

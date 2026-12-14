import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { armazenamentoPersistente, db, pedirArmazenamentoPersistente, salvarConfiguracao } from '../../db/db'
import { apagarCategoria } from '../../db/categorias'
import { BackupInvalido, exportarBackupParaArquivo, restaurarBackup } from '../../db/backup'
import type { Categoria } from '../../domain/types'
import { useCategorias } from '../../app/useCategoriaAtiva'
import { CategoriaForm } from '../categorias/CategoriaForm'
import { reduzirImagem } from '../../ui/imagem'
import { useObjectUrl } from '../../ui/useObjectUrl'
import { Folha } from '../../ui/Folha'
import { Botao, Campo, Cartao, Entrada, Titulo } from '../../ui/ui'

export default function AjustesPage() {
  return (
    <div className="space-y-6">
      <Titulo>Ajustes</Titulo>
      <SecaoCategorias />
      <SecaoTime />
      <SecaoBackup />
    </div>
  )
}

function SecaoCategorias() {
  const categorias = useCategorias()
  const [editando, setEditando] = useState<Categoria | 'nova' | null>(null)

  async function apagar(c: Categoria) {
    const jogos = await db.jogos.where('categoriaId').equals(c.id).count()
    const atletas = await db.atletas.where('categoriaId').equals(c.id).count()
    const aviso = `Apagar a categoria ${c.nome}? Isso apaga ${atletas} atleta(s) e ${jogos} jogo(s) dela e não pode ser desfeito.`
    if (confirm(aviso)) await apagarCategoria(c.id)
  }

  return (
    <section>
      <div className="mb-2 flex items-center justify-between">
        <h2 className="font-bold">Categorias</h2>
        <Botao variante="secundario" onClick={() => setEditando('nova')}>
          + Categoria
        </Botao>
      </div>
      <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl bg-white ring-1 ring-slate-200">
        {categorias?.map((c) => (
          <li key={c.id} className="flex items-center gap-2 px-4 py-3">
            <div className="flex-1">
              <p className="font-semibold">{c.nome}</p>
              <p className="text-sm text-slate-500">
                Temporada {c.temporada} · jogos de {c.duracaoPadraoMin} min
              </p>
            </div>
            <button type="button" className="p-2 text-sm font-semibold text-time" onClick={() => setEditando(c)}>
              Editar
            </button>
            <button type="button" className="p-2 text-sm text-red-700" onClick={() => void apagar(c)}>
              Apagar
            </button>
          </li>
        ))}
        {categorias?.length === 0 && <li className="px-4 py-3 text-slate-500">Nenhuma categoria.</li>}
      </ul>
      {editando && (
        <Folha titulo={editando === 'nova' ? 'Nova categoria' : 'Editar categoria'} aoFechar={() => setEditando(null)}>
          <CategoriaForm categoria={editando === 'nova' ? undefined : editando} aoSalvar={() => setEditando(null)} />
        </Folha>
      )}
    </section>
  )
}

function SecaoTime() {
  const config = useLiveQuery(() => db.configuracao.get('app'), [])
  const escudoUrl = useObjectUrl(config?.escudo)
  const [nome, setNome] = useState<string>()

  return (
    <section>
      <h2 className="mb-2 font-bold">Time (opcional)</h2>
      <Cartao className="space-y-3">
        <Campo rotulo="Nome do time">
          <Entrada
            value={nome ?? config?.nomeTime ?? ''}
            placeholder="FutStats"
            onChange={(e) => setNome(e.target.value)}
            onBlur={() => nome !== undefined && void salvarConfiguracao({ nomeTime: nome.trim() || undefined })}
          />
        </Campo>
        <div className="flex items-start gap-4">
          <Campo rotulo="Cor do time">
            <input
              type="color"
              className="h-11 w-16 rounded-lg border border-slate-300"
              value={config?.corPrimaria ?? '#15803d'}
              onChange={(e) => void salvarConfiguracao({ corPrimaria: e.target.value })}
            />
          </Campo>
          <div className="flex-1">
            <span className="mb-1 block text-sm font-medium text-slate-600">Escudo</span>
            <div className="flex min-h-11 items-center gap-3">
              {escudoUrl && <img src={escudoUrl} alt="Escudo" className="h-11 w-11 object-contain" />}
              <label className="cursor-pointer text-sm font-semibold text-time">
                {config?.escudo ? 'Trocar' : 'Escolher imagem'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const f = e.target.files?.[0]
                    if (f) await salvarConfiguracao({ escudo: await reduzirImagem(f, 256, 0.9) })
                  }}
                />
              </label>
              {config?.escudo && (
                <button
                  type="button"
                  className="text-sm text-slate-500"
                  onClick={() => void salvarConfiguracao({ escudo: undefined })}
                >
                  Remover
                </button>
              )}
            </div>
          </div>
        </div>
        {config?.corPrimaria && (
          <button
            type="button"
            className="text-sm text-slate-500"
            onClick={() => void salvarConfiguracao({ corPrimaria: undefined })}
          >
            Voltar à cor padrão
          </button>
        )}
      </Cartao>
    </section>
  )
}

function SecaoBackup() {
  const config = useLiveQuery(() => db.configuracao.get('app'), [])
  const [persistente, setPersistente] = useState<boolean>()
  const [mensagem, setMensagem] = useState<{ tipo: 'ok' | 'erro'; texto: string }>()
  const [restaurando, setRestaurando] = useState(false)
  const entradaArquivo = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void armazenamentoPersistente().then(setPersistente)
  }, [])

  async function exportar() {
    setMensagem(undefined)
    try {
      await exportarBackupParaArquivo()
      setMensagem({ tipo: 'ok', texto: 'Backup gerado. Guarde o arquivo no Drive ou mande para você no WhatsApp.' })
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setMensagem({ tipo: 'erro', texto: 'Não foi possível gerar o backup.' })
    }
  }

  async function importar(arquivo?: File) {
    if (entradaArquivo.current) entradaArquivo.current.value = ''
    if (!arquivo) return
    if (!confirm('Restaurar este backup substitui TODOS os dados deste celular. Continuar?')) return
    setRestaurando(true)
    setMensagem(undefined)
    try {
      await restaurarBackup(JSON.parse(await arquivo.text()))
      setMensagem({ tipo: 'ok', texto: 'Backup restaurado.' })
    } catch (e) {
      const texto = e instanceof BackupInvalido ? e.message : 'Não consegui ler este arquivo. É um backup do FutStats?'
      setMensagem({ tipo: 'erro', texto })
    } finally {
      setRestaurando(false)
    }
  }

  const ultimo = config?.ultimoBackupEm
    ? new Date(config.ultimoBackupEm).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })
    : 'nunca'

  return (
    <section>
      <h2 className="mb-2 font-bold">Backup</h2>
      <Cartao className="space-y-3">
        <p className="text-sm text-slate-600">
          Os dados ficam só neste celular. Limpar os dados do navegador ou perder o celular apaga tudo, por isso
          exporte um backup de tempos em tempos.
        </p>
        <p className="text-sm">
          Último backup: <strong>{ultimo}</strong>
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Botao onClick={() => void exportar()}>Exportar backup</Botao>
          <Botao variante="secundario" disabled={restaurando} onClick={() => entradaArquivo.current?.click()}>
            {restaurando ? 'Restaurando…' : 'Restaurar backup'}
          </Botao>
        </div>
        <input
          ref={entradaArquivo}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => void importar(e.target.files?.[0])}
        />
        {mensagem && (
          <p className={`text-sm ${mensagem.tipo === 'ok' ? 'text-green-700' : 'text-red-700'}`}>{mensagem.texto}</p>
        )}
        <p className="text-xs text-slate-500">
          Armazenamento protegido:{' '}
          {persistente === undefined ? '…' : persistente ? 'sim' : 'não'}
          {persistente === false && (
            <button
              type="button"
              className="ml-2 font-semibold text-time underline"
              onClick={() => void pedirArmazenamentoPersistente().then(setPersistente)}
            >
              pedir proteção
            </button>
          )}
        </p>
      </Cartao>
    </section>
  )
}

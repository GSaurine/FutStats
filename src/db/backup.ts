import type { Atleta, Categoria, Configuracao, Jogo, Participacao } from '../domain/types'
import { db, salvarConfiguracao, type FutStatsDB } from './db'

export const FORMATO_BACKUP = 'futstats-backup'
export const VERSAO_BACKUP = 1

type ComFoto<T> = Omit<T, 'foto' | 'escudo'> & { foto?: string; escudo?: string }

export interface ArquivoBackup {
  formato: typeof FORMATO_BACKUP
  versao: number
  geradoEm: string
  categorias: Categoria[]
  atletas: ComFoto<Atleta>[]
  jogos: Jogo[]
  participacoes: Participacao[]
  configuracao: ComFoto<Configuracao> | null
}

async function blobParaDataUrl(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return `data:${blob.type || 'application/octet-stream'};base64,${btoa(bin)}`
}

function dataUrlParaBlob(url: string): Blob {
  const [cabecalho, dados] = url.split(',', 2)
  const tipo = /data:([^;]+)/.exec(cabecalho)?.[1] ?? 'application/octet-stream'
  const bin = atob(dados)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return new Blob([bytes], { type: tipo })
}

export async function gerarBackup(banco: FutStatsDB = db): Promise<ArquivoBackup> {
  const [categorias, atletas, jogos, participacoes, config] = await Promise.all([
    banco.categorias.toArray(),
    banco.atletas.toArray(),
    banco.jogos.toArray(),
    banco.participacoes.toArray(),
    banco.configuracao.get('app'),
  ])
  const atletasSerializadas = await Promise.all(
    atletas.map(async ({ foto, ...resto }) => ({
      ...resto,
      ...(foto ? { foto: await blobParaDataUrl(foto) } : {}),
    })),
  )
  let configuracao: ArquivoBackup['configuracao'] = null
  if (config) {
    const { escudo, ...resto } = config
    configuracao = { ...resto, ...(escudo ? { escudo: await blobParaDataUrl(escudo) } : {}) }
  }
  return {
    formato: FORMATO_BACKUP,
    versao: VERSAO_BACKUP,
    geradoEm: new Date().toISOString(),
    categorias,
    atletas: atletasSerializadas,
    jogos,
    participacoes,
    configuracao,
  }
}

export class BackupInvalido extends Error {}

export function validarBackup(dados: unknown): ArquivoBackup {
  const b = dados as Partial<ArquivoBackup> | null
  if (!b || typeof b !== 'object' || b.formato !== FORMATO_BACKUP) {
    throw new BackupInvalido('Este arquivo não é um backup do FutStats.')
  }
  if (typeof b.versao !== 'number' || b.versao > VERSAO_BACKUP) {
    throw new BackupInvalido('Este backup foi feito por uma versão mais nova do app. Atualize o app e tente de novo.')
  }
  for (const campo of ['categorias', 'atletas', 'jogos', 'participacoes'] as const) {
    if (!Array.isArray(b[campo])) throw new BackupInvalido(`Backup incompleto: falta a lista de ${campo}.`)
  }
  return b as ArquivoBackup
}

/** Substitui TODOS os dados do app pelo conteúdo do backup. */
export async function restaurarBackup(dados: unknown, banco: FutStatsDB = db): Promise<void> {
  const b = validarBackup(dados)
  const atletas: Atleta[] = b.atletas.map(({ foto, ...resto }) => ({
    ...resto,
    ...(foto ? { foto: dataUrlParaBlob(foto) } : {}),
  }))
  let configuracao: Configuracao | undefined
  if (b.configuracao) {
    const { escudo, ...resto } = b.configuracao
    configuracao = { ...resto, id: 'app', ...(escudo ? { escudo: dataUrlParaBlob(escudo) } : {}) }
  }
  await banco.transaction(
    'rw',
    [banco.categorias, banco.atletas, banco.jogos, banco.participacoes, banco.configuracao],
    async () => {
      await Promise.all([
        banco.categorias.clear(),
        banco.atletas.clear(),
        banco.jogos.clear(),
        banco.participacoes.clear(),
        banco.configuracao.clear(),
      ])
      await banco.categorias.bulkAdd(b.categorias)
      await banco.atletas.bulkAdd(atletas)
      await banco.jogos.bulkAdd(b.jogos)
      await banco.participacoes.bulkAdd(b.participacoes)
      if (configuracao) await banco.configuracao.put(configuracao)
    },
  )
}

export function nomeArquivoBackup(agora = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0')
  return `FutStats_backup_${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}.json`
}

/** Gera o arquivo e entrega pelo menu de compartilhar do Android, ou baixa no computador. */
export async function exportarBackupParaArquivo(banco: FutStatsDB = db): Promise<void> {
  const backup = await gerarBackup(banco)
  const nome = nomeArquivoBackup()
  const arquivo = new File([JSON.stringify(backup)], nome, { type: 'application/json' })
  await entregarArquivo(arquivo)
  await salvarConfiguracao({ ultimoBackupEm: Date.now() }, banco)
}

export async function entregarArquivo(arquivo: File): Promise<void> {
  if (navigator.canShare?.({ files: [arquivo] })) {
    try {
      await navigator.share({ files: [arquivo], title: arquivo.name })
      return
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e
      // se o compartilhamento falhar, cai para o download
    }
  }
  const url = URL.createObjectURL(arquivo)
  const a = document.createElement('a')
  a.href = url
  a.download = arquivo.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

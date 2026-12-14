import { db } from '../db/db'
import { entregarArquivo } from '../db/backup'
import type { Categoria } from '../domain/types'
import { montarPlanilha, nomeArquivoPlanilha } from './planilha'

/** Gera a planilha .xlsx da categoria e entrega pelo compartilhar do Android (ou download no computador). */
export async function exportarExcel(categoria: Categoria): Promise<void> {
  const [atletas, jogos] = await Promise.all([
    db.atletas.where('categoriaId').equals(categoria.id).toArray(),
    db.jogos.where('categoriaId').equals(categoria.id).toArray(),
  ])
  const parts = await db.participacoes.where('jogoId').anyOf(jogos.map((j) => j.id)).toArray()
  const abas = montarPlanilha(atletas, jogos, parts)
  // o tipo da biblioteca é mais estrito que o nosso; a estrutura é a mesma
  // biblioteca carregada só quando for exportar, para o app abrir mais rápido
  const { default: writeXlsxFile } = await import('write-excel-file/browser')
  const blob = await writeXlsxFile(abas).toBlob()
  const arquivo = new File([blob], nomeArquivoPlanilha(categoria), {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  await entregarArquivo(arquivo)
}

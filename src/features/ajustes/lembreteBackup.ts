const DIA = 24 * 60 * 60 * 1000

/** Lembra o backup quando há jogos e o último backup tem mais de 14 dias (ou nunca foi feito). */
export function precisaDeBackup(ultimoBackupEm: number | undefined, totalJogos: number, agora = Date.now()): boolean {
  if (totalJogos === 0) return false
  if (!ultimoBackupEm) return true
  return agora - ultimoBackupEm > 14 * DIA
}

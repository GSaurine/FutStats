import { Link } from 'react-router-dom'
import { Cartao } from '../../ui/ui'
import { CategoriaForm } from './CategoriaForm'

export default function PrimeiraCategoria() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold">Bem-vindo ao FutStats</h1>
        <p className="mt-1 text-slate-600">
          Comece criando a primeira categoria. Cada categoria tem o próprio elenco e os próprios jogos.
        </p>
      </div>
      <Cartao>
        <CategoriaForm aoSalvar={() => {}} />
      </Cartao>
      <p className="text-center text-sm text-slate-500">
        Já usava o app em outro celular?{' '}
        <Link to="/ajustes" className="font-semibold text-time underline">
          Restaurar um backup
        </Link>
      </p>
    </div>
  )
}

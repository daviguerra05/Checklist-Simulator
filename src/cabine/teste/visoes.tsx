import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../../estilo.css'
import { PaginaDasVisoes } from './PaginaDasVisoes'

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Elemento #root não encontrado')

createRoot(raiz).render(
  <StrictMode>
    <PaginaDasVisoes />
  </StrictMode>,
)

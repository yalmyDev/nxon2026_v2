import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { DragProvider } from './context/DragContext'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DragProvider>
      <App />
    </DragProvider>
  </StrictMode>,
)

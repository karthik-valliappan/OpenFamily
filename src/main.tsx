import { StrictMode, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { RegionProvider } from './components/Region'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Suspense fallback={<p role="status" className="p-12 text-center text-stone-600">Opening OpenFamily...</p>}>
      <RegionProvider><App /></RegionProvider>
    </Suspense>
  </StrictMode>,
)

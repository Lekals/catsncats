import { StrictMode, lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Planche de dessin des chats, uniquement en développement.
const Gallery = lazy(() => import('./dev/Gallery.tsx'))
const RigLab = lazy(() => import('./dev/RigLab.tsx'))
const params = new URLSearchParams(location.search)
const showGallery = import.meta.env.DEV && params.has('gallery')
const showRig = import.meta.env.DEV && params.has('rig')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showGallery || showRig ? (
      <Suspense>{showRig ? <RigLab /> : <Gallery />}</Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)

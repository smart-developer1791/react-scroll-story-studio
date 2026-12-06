import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerScrollStory } from './engine/element'
import App from './App'
import './index.css'

registerScrollStory()
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)

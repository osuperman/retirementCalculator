import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import './styles/compact.css'
import './styles/controls.css'
import './styles/notices.css'
import './styles/print.css'
import './styles/reading.css'
import PlannerErrorBoundary from './ui/PlannerErrorBoundary.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <PlannerErrorBoundary>
      <App />
    </PlannerErrorBoundary>
  </StrictMode>,
)

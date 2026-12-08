import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// Bootstrap nạp trước, index.css nạp sau để ghi đè theo thiết kế
import 'bootstrap/dist/css/bootstrap.min.css'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

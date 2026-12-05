import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './World.jsx'

fetch('/models/world.json')
  .then((r) => r.json())
  .then((world) => createRoot(document.getElementById('root')).render(<App world={world} />))

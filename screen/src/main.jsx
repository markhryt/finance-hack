import React from 'react'
import { createRoot } from 'react-dom/client'
import App from './World.jsx'
import { connect } from './live.js'
import DiffDrawer from './DiffDrawer.jsx'
import KillCounter from './KillCounter.jsx'
import RewindCaption from './RewindCaption.jsx'
import WhyCard from './WhyCard.jsx'
import './archil-panels.css'
import QrCard from './QrCard.jsx'
import StatusStrip from './StatusStrip.jsx'
import LadderStrip from './LadderStrip.jsx'

connect() // live server data for every component (does nothing when there is no server)

fetch(import.meta.env.BASE_URL + 'models/world.json')
  .then((r) => r.json())
  .then((world) => createRoot(document.getElementById('root')).render(<App world={world} />))

// Archil panels (p2) get their own root, so they show even if the 3D scene is still loading.
const panels = document.body.appendChild(document.createElement('div'))
panels.id = 'archil-panels'
createRoot(panels).render(<><DiffDrawer /><KillCounter /><RewindCaption /><QrCard /><StatusStrip /><LadderStrip /><WhyCard /></>)

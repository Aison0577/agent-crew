import React from 'react'; import { createRoot } from 'react-dom/client'; import App from './App.jsx'; import names from './crew.json'; import '@fontsource-variable/space-grotesk'; import './app.css';
// Load every character up front so none pops in late.
window.faces = names.map((_, i) => { const p = new Image(); p.src = `./crew/${i}.webp`; return p; });
createRoot(document.getElementById('root')).render(<App />);

import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { installPrintFont } from './utils/printFont'

installPrintFont();

createRoot(document.getElementById("root")!).render(<App />);

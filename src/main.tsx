// ColorForge React 19 entrypoint
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Mount application to #root
createRoot(document.getElementById('root')!).render(<App />);

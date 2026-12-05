import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './aosp/tokens.generated.css';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

import { createRoot } from 'react-dom/client';
import App from './App';
import { registerSW } from 'virtual:pwa-register';

registerSW({ immediate: true });

const container = document.getElementById('root')!;
createRoot(container).render(<App />);


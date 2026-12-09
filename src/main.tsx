import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import { App } from './app/App';

const root = document.getElementById('root');
if (root) createRoot(root).render(<App />);

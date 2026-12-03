import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { fetchCatalogCategories } from './catalog/api';
import './index.css';

// Start the categories request (deduped by the api.ts cache) before React
// mounts: the API scales to zero, so this also starts its cold boot as early
// as possible instead of after the collections strip first renders.
fetchCatalogCategories().catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

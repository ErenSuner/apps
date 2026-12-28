import '@fontsource-variable/sofia-sans/wght.css';
import '@fontsource-variable/sofia-sans-extra-condensed/wght.css';
import './stil.css';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { ClaudeDepo } from './depo/claude';
import { UygulamaDepo } from './depo/uygulama';
import { gorunumBaslat } from './gorunum';
import { pwaBaslat } from './kurulum';

gorunumBaslat();
const depo = __CLAUDE__ ? new ClaudeDepo() : new UygulamaDepo();
createRoot(document.getElementById('kok')!).render(<App depo={depo} />);

if (!__CLAUDE__ && import.meta.env.PROD) pwaBaslat();

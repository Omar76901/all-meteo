import '@fontsource/barlow/latin-400.css';
import '@fontsource/barlow/latin-ext-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-ext-500.css';
import '@fontsource/barlow/latin-600.css';
import '@fontsource/barlow/latin-ext-600.css';
import '@fontsource/barlow-semi-condensed/latin-500.css';
import '@fontsource/barlow-semi-condensed/latin-ext-500.css';
import '@fontsource/barlow-semi-condensed/latin-600.css';
import '@fontsource/barlow-semi-condensed/latin-ext-600.css';
import 'leaflet/dist/leaflet.css';
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { MESSAGES, readLang } from './i18n'
import { I18nProvider } from './state/i18n.tsx'
import { ThemeProvider } from './state/theme.tsx'
import { UnitsProvider } from './state/units.tsx'

// GitHub Pages does not allow the frame-ancestors header (and it is ignored in the CSP <meta>):
// inside another site's iframe the app does not start, to prevent clickjacking
// (e.g. tricking the user into clicking the location button that asks for the location)
const framed = (() => {
  try {
    return window.top !== window.self;
  } catch {
    return true; // access to window.top denied: we are in a cross-origin frame
  }
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {framed ? (
      // the app's fixed address, not the current URL: whoever frames the page controls its parameters
      <a href={import.meta.env.BASE_URL} target="_blank" rel="noopener noreferrer" className="notice">
        {MESSAGES[readLang()].openInNewTab}
      </a>
    ) : (
      <I18nProvider>
        <ThemeProvider>
          <UnitsProvider>
            <App />
          </UnitsProvider>
        </ThemeProvider>
      </I18nProvider>
    )}
  </StrictMode>,
)

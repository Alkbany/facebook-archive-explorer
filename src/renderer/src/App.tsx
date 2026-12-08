import { useEffect, useState } from 'react';
import { useArchive } from './state/useArchive';
import { createPreviewModel } from './state/preview-model';
import { ArchiveShell } from './ui/shell/ArchiveShell';
import { UiKit } from './ui/shell/UiKit';
import type { NavigationKey } from './ui/strings.en';

type Theme = 'system' | 'light' | 'dark';
type Preview = { screen: NavigationKey; theme: Theme };

function previewFromHash(): Preview | null {
  const match = window.location.hash.match(/^#\/preview\/(system|light|dark)\/(overview|conversations|photos|friends|activity|search|files|groups|events|marketplace|saved-items|other|imports|compare|backups|settings)$/);
  return match ? { theme: match[1] as Theme, screen: match[2] as NavigationKey } : null;
}

export default function App() {
  const [preview, setPreview] = useState<Preview | null>(previewFromHash);
  useEffect(() => {
    const updatePreview = () => setPreview(previewFromHash());
    window.addEventListener('hashchange', updatePreview);
    return () => window.removeEventListener('hashchange', updatePreview);
  }, []);

  if (import.meta.env.DEV && window.location.hash === '#/kit') return <UiKit />;
  if (preview) return <ArchiveShell key={preview.theme + '-' + preview.screen} model={createPreviewModel(preview.screen)} initialTheme={preview.theme} />;
  return <LiveArchiveApp />;
}

function LiveArchiveApp() {
  const model = useArchive();
  return <ArchiveShell model={model} />;
}

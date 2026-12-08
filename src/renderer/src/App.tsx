import { useEffect, useState } from 'react';
import { useArchive } from './state/useArchive';
import { createPreviewModel } from './state/preview-model';
import { ArchiveShell } from './ui/shell/ArchiveShell';
import { UiKit } from './ui/shell/UiKit';
import type { NavigationKey } from './ui/strings.en';

function previewRouteFromHash(): NavigationKey | null {
  const match = window.location.hash.match(/^#\/preview\/(overview|conversations|photos|friends|activity|search|files|groups|events|marketplace|saved-items|other|imports|compare|backups|settings)$/);
  return match ? match[1] as NavigationKey : null;
}

export default function App() {
  const [previewRoute, setPreviewRoute] = useState<NavigationKey | null>(previewRouteFromHash);
  useEffect(() => {
    const updatePreviewRoute = () => setPreviewRoute(previewRouteFromHash());
    window.addEventListener('hashchange', updatePreviewRoute);
    return () => window.removeEventListener('hashchange', updatePreviewRoute);
  }, []);

  if (import.meta.env.DEV && window.location.hash === '#/kit') return <UiKit />;
  if (previewRoute) return <ArchiveShell model={createPreviewModel(previewRoute)} />;
  return <LiveArchiveApp />;
}

function LiveArchiveApp() {
  const model = useArchive();
  return <ArchiveShell model={model} />;
}

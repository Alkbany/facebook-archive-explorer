import { useArchive } from './state/useArchive';
import { ArchiveShell } from './ui/shell/ArchiveShell';
import { UiKit } from './ui/shell/UiKit';

export default function App() {
  const model = useArchive();
  if (import.meta.env.DEV && window.location.hash === '#/kit') return <UiKit />;
  return <ArchiveShell model={model} />;
}
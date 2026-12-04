import type { ReactNode } from 'react';

type AppFrameProps = {
  activeNavigation: string;
  hasInspection: boolean;
  hasFileInventory: boolean;
  sidebar: ReactNode;
  header: ReactNode;
  children: ReactNode;
};

/**
 * Stable desktop application frame.
 * Workspace content is rendered inside this frame; navigation and workspace
 * views can evolve independently without CSS visibility tricks on the root.
 */
export function AppFrame({
  activeNavigation,
  hasInspection,
  hasFileInventory,
  sidebar,
  header,
  children
}: AppFrameProps) {
  return (
    <div className="app-shell" data-shell-version="2">
      <a className="skip-link" href="#workspace-content">Skip to workspace content</a>
      {sidebar}
      <main
        id="workspace-content"
        className="main-content"
        data-active-navigation={activeNavigation}
        data-has-inspection={hasInspection ? 'true' : 'false'}
        data-has-file-inventory={hasFileInventory ? 'true' : 'false'}
      >
        {header}
        {children}
      </main>
    </div>
  );
}

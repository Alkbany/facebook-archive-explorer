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
 * Stable desktop application frame for the primary navigation, command bar,
 * and route-aware workspace outlet.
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
    <div className="app-shell app-shell--studio" data-shell-version="4" data-visual-system="reference-led-workspaces">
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
        <div className="workspace-outlet" data-active-workspace={activeNavigation}>
          {children}
        </div>
      </main>
    </div>
  );
}

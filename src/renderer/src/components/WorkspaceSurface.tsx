import type { ReactNode } from 'react';

export type WorkspaceKind = 'home' | 'home-management' | 'home-footer' | 'inventory' | 'files' | 'search' | 'people' | 'messages' | 'media' | 'activity' | 'records';

type WorkspaceSurfaceProps = {
  kind: WorkspaceKind;
  active?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
};

/** A semantic, route-aware boundary for an independent application workspace. */
export function WorkspaceSurface({ kind, active = true, id, className, children }: WorkspaceSurfaceProps) {
  return (
    <section
      id={id}
      hidden={!active}
      className={className ? `workspace-surface workspace-surface--${kind} ${className}` : `workspace-surface workspace-surface--${kind}`}
      data-workspace-surface={kind}
      aria-hidden={!active}
    >
      {children}
    </section>
  );
}

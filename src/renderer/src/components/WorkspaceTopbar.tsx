import type { ReactNode } from 'react';

type WorkspaceTopbarProps = { id?: string; children: ReactNode };

/** Persistent command/search bar shared by all archive workspaces. */
export function WorkspaceTopbar({ id, children }: WorkspaceTopbarProps) {
  return <header id={id} className="topbar">{children}</header>;
}

import type { ReactNode } from 'react';

type WorkspaceHeadingProps = { eyebrow: string; title: string; description?: string; meta?: ReactNode; actions?: ReactNode; className?: string };

export function WorkspaceHeading({ eyebrow, title, description, meta, actions, className = '' }: WorkspaceHeadingProps) {
  return (
    <header className={className ? `workspace-heading ${className}` : 'workspace-heading'}>
      <div className="workspace-heading-copy">
        <p className="eyebrow">{eyebrow}</p>
        <h3>{title}</h3>
        {description && <p className="workspace-heading-description">{description}</p>}
      </div>
      {(meta || actions) && <div className="workspace-heading-trailing">{meta}{actions}</div>}
    </header>
  );
}

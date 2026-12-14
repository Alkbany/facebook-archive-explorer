import { useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useCompare } from '../../state/useCompare';
import { Badge, Button, EmptyState, Field, Panel } from '../../ui/components/Primitives';

const comparisonSections = [
  'all', 'messages', 'posts', 'comments', 'likes_and_reactions',
  'photos_and_videos', 'friends', 'events', 'marketplace', 'saved_items', 'other'
] as const;

export function CompareScreen({ model }: { model: ArchiveModel }) {
  const state = useCompare(model);
  const [older, setOlder] = useState(model.comparisonBaselineId);
  const [newer, setNewer] = useState(model.comparisonTargetId);
  const accounts = new Set(model.savedBackups.map(item => item.accountName));
  const loadChanges = (page = 1) => void model.loadComparisonChanges(
    model.comparisonBaselineId,
    model.comparisonTargetId,
    model.comparisonChangeFilter,
    model.comparisonChangeSection,
    model.comparisonChangeQuery,
    page
  );

  return (
    <div className="screen-stack">
      <Panel className="compare-hero">
        <span className="eyebrow">SNAPSHOT HISTORY</span>
        <h2>See what changed between backups.</h2>
        <p>Compare two snapshots from the same Facebook account. All comparison runs locally.</p>
        <div className="compare-selects">
          <label>Older backup
            <select value={older} onChange={event => { setOlder(event.currentTarget.value); model.setComparisonBaselineId(event.currentTarget.value); }}>
              <option value="">Choose backup</option>
              {model.savedBackups.map(item => <option key={item.id} value={item.id}>{item.accountName} · {item.backupName}</option>)}
            </select>
          </label>
          <label>Newer backup
            <select value={newer} onChange={event => { setNewer(event.currentTarget.value); model.setComparisonTargetId(event.currentTarget.value); }}>
              <option value="">Choose backup</option>
              {model.savedBackups.map(item => <option key={item.id} value={item.id}>{item.accountName} · {item.backupName}</option>)}
            </select>
          </label>
          <Button
            variant="primary"
            loading={state.isComparingBackups}
            disabled={!older || !newer || older === newer}
            onClick={() => void model.compareBackups()}
          >
            Compare
          </Button>
        </div>
        <small>{accounts.size} {accounts.size===1?'account':'accounts'} represented in local backups.</small>
      </Panel>

      {state.comparisonReport ? (
        <Panel className="compare-results">
          <div className="stat-grid compare-stat-grid">
            <div className="compare-stat"><strong>{state.comparisonReport.added.toLocaleString()}</strong><span>Added</span></div>
            <div className="compare-stat"><strong>{state.comparisonReport.removed.toLocaleString()}</strong><span>Removed</span></div>
            <div className="compare-stat"><strong>{state.comparisonReport.changed.toLocaleString()}</strong><span>Changed</span></div>
          </div>
          <div className="panel-heading">
            <h3>Changes</h3>
            <div className="compare-export-actions">
              <Button size="small" onClick={() => { model.setComparisonExportFormat('csv'); void model.exportComparisonChanges(); }}>Export CSV</Button>
              <Button size="small" onClick={() => { model.setComparisonExportFormat('json'); void model.exportComparisonChanges(); }}>Export JSON</Button>
            </div>
          </div>
          <div className="compare-filters">
            <div className="segmented-control" role="group" aria-label="Change type">
              {(['all', 'added', 'removed', 'changed'] as const).map(value => (
                <button type="button" key={value} aria-pressed={model.comparisonChangeFilter === value} className={model.comparisonChangeFilter === value ? 'is-active' : ''}
                  onClick={() => { model.setComparisonChangeFilter(value); void model.loadComparisonChanges(older, newer, value, model.comparisonChangeSection, model.comparisonChangeQuery, 1); }}>
                  {value[0].toUpperCase() + value.slice(1)}
                </button>
              ))}
            </div>
            <label>
              <span className="sr-only">Filter by section</span>
              <select value={model.comparisonChangeSection} aria-label="Filter by section"
                onChange={event => { model.setComparisonChangeSection(event.currentTarget.value); void model.loadComparisonChanges(older, newer, model.comparisonChangeFilter, event.currentTarget.value, model.comparisonChangeQuery, 1); }}>
                {comparisonSections.map(value => <option key={value} value={value}>{value === 'all' ? 'All sections' : value.replaceAll('_', ' ')}</option>)}
              </select>
            </label>
            <Field label="Search changes" value={model.comparisonChangeQuery} onChange={model.setComparisonChangeQuery}
              placeholder="Search titles and source paths"
              onKeyDown={event => { if (event.key === 'Enter') loadChanges(1); }} />
            <Button size="small" variant="ghost" onClick={() => loadChanges(1)}>Apply filters</Button>
          </div>
          <div className="comparison-change-list">
            {state.comparisonChanges?.changes.map((change, index) => (
              <div className="data-row" key={index}>
                <Badge>{change.changeKind}</Badge>
                <strong>{change.comparedTitle ?? change.previousTitle ?? change.sectionKey}</strong>
                <span><bdi dir="ltr">{change.sourcePath}</bdi></span>
              </div>
            ))}
          </div>
          {state.comparisonChanges?.changes.length === 0 && <EmptyState title="No changes match these filters" description="Try another section, change type or search phrase." />}
        </Panel>
      ) : (
        <EmptyState title="Compare two backups" description="Choose two snapshots from the same account to see what changed." />
      )}
    </div>
  );
}

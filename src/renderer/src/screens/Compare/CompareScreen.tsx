import { useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useCompare } from '../../state/useCompare';
import { screenStrings } from '../../ui/strings.en';
import { Badge, Button, EmptyState, Field, Panel } from '../../ui/components/Primitives';

const comparisonSections = [
  'all', 'messages', 'posts', 'comments', 'likes_and_reactions',
  'photos_and_videos', 'friends', 'events', 'marketplace', 'saved_items', 'other'
] as const;

export function CompareScreen({ model }: { model: ArchiveModel }) {
  const copy = screenStrings.compare;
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
        <span className="eyebrow">{copy.kicker}</span>
        <h2>{copy.title}</h2>
        <p>{copy.description}</p>
        <div className="compare-selects">
          <label>{copy.olderBackup}
            <select value={older} onChange={event => { setOlder(event.currentTarget.value); model.setComparisonBaselineId(event.currentTarget.value); }}>
              <option value="">{copy.chooseBackup}</option>
              {model.savedBackups.map(item => <option key={item.id} value={item.id}>{item.accountName} · {item.backupName}</option>)}
            </select>
          </label>
          <label>{copy.newerBackup}
            <select value={newer} onChange={event => { setNewer(event.currentTarget.value); model.setComparisonTargetId(event.currentTarget.value); }}>
              <option value="">{copy.chooseBackup}</option>
              {model.savedBackups.map(item => <option key={item.id} value={item.id}>{item.accountName} · {item.backupName}</option>)}
            </select>
          </label>
          <Button
            variant="primary"
            loading={state.isComparingBackups}
            disabled={!older || !newer || older === newer}
            onClick={() => void model.compareBackups()}
          >
            {copy.compare}
          </Button>
        </div>
        <small>{copy.accountCount(accounts.size)}</small>
      </Panel>

      {state.comparisonReport ? (
        <Panel className="compare-results">
          <div className="stat-grid compare-stat-grid">
            <div className="compare-stat"><strong>{state.comparisonReport.added.toLocaleString()}</strong><span>{copy.added}</span></div>
            <div className="compare-stat"><strong>{state.comparisonReport.removed.toLocaleString()}</strong><span>{copy.removed}</span></div>
            <div className="compare-stat"><strong>{state.comparisonReport.changed.toLocaleString()}</strong><span>{copy.changed}</span></div>
          </div>
          <div className="panel-heading">
            <h3>{copy.changes}</h3>
            <div className="compare-export-actions">
              <Button size="small" onClick={() => { model.setComparisonExportFormat('csv'); void model.exportComparisonChanges(); }}>{copy.exportCSV}</Button>
              <Button size="small" onClick={() => { model.setComparisonExportFormat('json'); void model.exportComparisonChanges(); }}>{copy.exportJSON}</Button>
            </div>
          </div>
          <div className="compare-filters">
            <div className="segmented-control" role="group" aria-label={copy.changeType}>
              {(['all', 'added', 'removed', 'changed'] as const).map(value => (
                <button type="button" key={value} aria-pressed={model.comparisonChangeFilter === value} className={model.comparisonChangeFilter === value ? 'is-active' : ''}
                  onClick={() => { model.setComparisonChangeFilter(value); void model.loadComparisonChanges(older, newer, value, model.comparisonChangeSection, model.comparisonChangeQuery, 1); }}>
                  {copy.changeTypes[value]}
                </button>
              ))}
            </div>
            <label>
              <span className="sr-only">{copy.sectionFilter}</span>
              <select value={model.comparisonChangeSection} aria-label={copy.sectionFilter}
                onChange={event => { model.setComparisonChangeSection(event.currentTarget.value); void model.loadComparisonChanges(older, newer, model.comparisonChangeFilter, event.currentTarget.value, model.comparisonChangeQuery, 1); }}>
                {comparisonSections.map(value => <option key={value} value={value}>{value === 'all' ? copy.allSections : value.replaceAll('_', ' ')}</option>)}
              </select>
            </label>
            <Field label={copy.searchChanges} value={model.comparisonChangeQuery} onChange={model.setComparisonChangeQuery}
              placeholder={copy.searchPlaceholder}
              onKeyDown={event => { if (event.key === 'Enter') loadChanges(1); }} />
            <Button size="small" variant="ghost" onClick={() => loadChanges(1)}>{copy.applyFilters}</Button>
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
          {state.comparisonChanges?.changes.length === 0 && <EmptyState title={copy.noChanges} description={copy.noChangesHint} />}
        </Panel>
      ) : (
        <EmptyState title={copy.chooseTwoBackups} description={copy.chooseTwoHint} />
      )}
    </div>
  );
}

import { useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useSections } from '../../state/useSections';
import { dateText } from '../shared';
import { screenStrings, type NavigationKey } from '../../ui/strings.en';
import { Badge, Button, EmptyState, Panel } from '../../ui/components/Primitives';

type SectionKey = 'groups' | 'events' | 'marketplace' | 'saved-items' | 'other';

function readableSection(value: string) {
  return value.replaceAll('_', ' ').replace(/\b\w/g, letter => letter.toUpperCase());
}

export function SectionsScreen({ model, section, onNavigate }: {
  model: ArchiveModel;
  section: SectionKey;
  onNavigate: (key: NavigationKey) => void;
}) {
  const copy = screenStrings.sections;
  const state = useSections(model);
  const [selected, setSelected] = useState<number | null>(null);
  const [sectionKey, setSectionKey] = useState(model.fallbackSectionKey || 'groups');

  if (!model.inspection) return <EmptyState title={copy.openBackup} />;

  const isFallback = section === 'other' || section === 'groups';
  const fallbackItems = state.fallbackRecords?.records ?? [];
  const title = copy.titles[section];
  const selectedRecord = selected === null ? null : fallbackItems[selected];

  if (isFallback) {
    return (
      <div className="sections-layout">
        <Panel>
          <h2>{title}</h2>
          {section === 'other' ? (
            <>
              <p className="muted">{copy.otherDescription}</p>
              {state.fallbackSections.map(item => (
                <button
                  type="button"
                  className={'section-index-row' + (sectionKey === item.sectionKey ? ' is-selected' : '')}
                  key={item.sectionKey}
                  aria-current={sectionKey === item.sectionKey ? 'page' : undefined}
                  onClick={() => {
                    setSectionKey(item.sectionKey);
                    setSelected(null);
                    model.setFallbackSectionKey(item.sectionKey);
                    void model.loadFallbackArchiveRecords(item.sectionKey, 1, model.fallbackQuery);
                  }}
                >
                  <span>{readableSection(item.sectionKey)}</span>
                  <Badge>{item.recordCount.toLocaleString()}</Badge>
                </button>
              ))}
            </>
          ) : (
            <>
              <p className="muted">{copy.groupsDescription}</p>
              <div className="section-count-card">
                <strong>{(state.groupsFallbackSection?.recordCount ?? fallbackItems.length).toLocaleString()}</strong>
                <span>{copy.groupRecords}</span>
              </div>
              <Button size="small" variant="ghost" onClick={() => void model.loadFallbackArchiveRecords('groups', 1, '')}>{copy.refreshGroups}</Button>
            </>
          )}
        </Panel>
        <Panel>
          <div className="panel-heading">
            <div>
              <h3>{section === 'other' ? readableSection(sectionKey) : copy.groups}</h3>
              <span className="muted">{(state.fallbackRecords?.total ?? fallbackItems.length).toLocaleString()} records</span>
            </div>
            {selectedRecord && <Button size="small" variant="ghost" onClick={() => setSelected(null)}>{copy.closeDetails}</Button>}
          </div>
          <div className="section-record-list" role="region" aria-label={copy.fallbackResultsLabel} aria-busy={model.isLoadingFallbackRecords}><p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{copy.fallbackResultCount(state.fallbackRecords?.total??fallbackItems.length)}</p>
            {fallbackItems.map((record, index) => (
              <button
                type="button"
                className={'section-record-row' + (selected === index ? ' is-selected' : '')}
                key={record.id}
                onClick={() => setSelected(index)}
                aria-expanded={selected === index}
              >
                <span>
                  <strong>{record.title ?? readableSection(record.sectionKey)}</strong>
                  <small>{record.body ?? record.sourcePath}</small>
                </span>
                <Badge>{readableSection(record.recordType)}</Badge>
              </button>
            ))}
          </div>
          {selectedRecord && (
            <div className="section-record-details">
              <h3>{selectedRecord.title ?? readableSection(selectedRecord.sectionKey)}</h3>
              {selectedRecord.body && <p dir="auto">{selectedRecord.body}</p>}
              <p className="source-path"><bdi dir="ltr">{selectedRecord.sourcePath}</bdi></p>
              <details>
                <summary>{copy.originalData}</summary>
                <pre>{selectedRecord.payloadPreview}</pre>
              </details>
            </div>
          )}
          {!fallbackItems.length && (
            <EmptyState
              title={section === 'groups' ? copy.noGroups : copy.noOtherRecords}
              description={copy.noRecordsHint}
              action={<Button onClick={() => onNavigate('imports')}>{copy.goToImports}</Button>}
            />
          )}
        </Panel>
      </div>
    );
  }

  const records = section === 'events' ? state.eventRecords : section === 'marketplace' ? state.marketplaceListings : state.savedItems;
  const recordsLoading = section === 'events' ? model.isLoadingEvents : section === 'marketplace' ? model.isLoadingMarketplace : model.isLoadingSavedItems;
  return (
    <div className="sections-layout">
      <Panel>
        <h2>{title}</h2>
        <p className="muted">{copy.importedHint}</p>
        <Badge>{records.length.toLocaleString()} {copy.loaded}</Badge>
      </Panel>
      <Panel role="region" aria-label={copy.resultsLabel(title)} aria-busy={recordsLoading}>
        <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">{copy.resultCount(title,records.length)}</p>
        {section === 'events' && state.eventRecords.map(item => (
          <article className="section-record-row" key={item.id}>
            <span><strong>{item.title}</strong><small>{item.description ?? item.locationName ?? item.rsvp}</small></span>
            <Badge>{dateText(item.startDateRaw)}</Badge>
          </article>
        ))}
        {section === 'marketplace' && state.marketplaceListings.map(item => (
          <article className="section-record-row" key={item.id}>
            <span><strong>{item.title}</strong><small>{item.price ?? item.description ?? item.category}</small></span>
            <Badge>{item.marketplace ?? 'Marketplace'}</Badge>
          </article>
        ))}
        {section === 'saved-items' && state.savedItems.map(item => (
          <article className="section-record-row" key={item.id}>
            <span><strong>{item.title}</strong><small>{item.description ?? item.contexts.map(x => x.name).filter(Boolean).join(', ')}</small></span>
            <Badge>{dateText(item.savedDateRaw)}</Badge>
          </article>
        ))}
        {records.length === 0 && (
          <EmptyState
            title={copy.noRecordsForSection(title)}
            description={copy.noRecordsGenericHint}
            action={<Button onClick={() => onNavigate('imports')}>{copy.goToImports}</Button>}
          />
        )}
      </Panel>
    </div>
  );
}

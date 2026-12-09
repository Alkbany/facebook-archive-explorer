import { useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useSections } from '../../state/useSections';
import { dateText } from '../shared';
import type { NavigationKey } from '../../ui/strings.en';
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
  const state = useSections(model);
  const [selected, setSelected] = useState<number | null>(null);
  const [sectionKey, setSectionKey] = useState(model.fallbackSectionKey || 'groups');

  if (!model.inspection) return <EmptyState title="Open a backup to browse archive sections" />;

  const isFallback = section === 'other' || section === 'groups';
  const fallbackItems = state.fallbackRecords?.records ?? [];
  const title = section === 'saved-items' ? 'Saved items' : section === 'other' ? 'Other records' : readableSection(section);
  const selectedRecord = selected === null ? null : fallbackItems[selected];

  if (isFallback) {
    return (
      <div className="sections-layout">
        <Panel>
          <h2>{title}</h2>
          {section === 'other' ? (
            <>
              <p className="muted">Browse records preserved from archive sections the app does not fully interpret.</p>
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
              <p className="muted">Groups preserved in this Facebook export.</p>
              <div className="section-count-card">
                <strong>{(state.groupsFallbackSection?.recordCount ?? fallbackItems.length).toLocaleString()}</strong>
                <span>group records found</span>
              </div>
              <Button size="small" variant="ghost" onClick={() => void model.loadFallbackArchiveRecords('groups', 1, '')}>Refresh groups</Button>
            </>
          )}
        </Panel>
        <Panel>
          <div className="panel-heading">
            <div>
              <h3>{section === 'other' ? readableSection(sectionKey) : 'Groups'}</h3>
              <span className="muted">{(state.fallbackRecords?.total ?? fallbackItems.length).toLocaleString()} records</span>
            </div>
            {selectedRecord && <Button size="small" variant="ghost" onClick={() => setSelected(null)}>Close details</Button>}
          </div>
          <div className="section-record-list">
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
                <summary>Original data</summary>
                <pre>{selectedRecord.payloadPreview}</pre>
              </details>
            </div>
          )}
          {!fallbackItems.length && (
            <EmptyState
              title={section === 'groups' ? 'No groups found' : 'No other records found'}
              description="This backup may not include this section, or its records have not been imported yet."
              action={<Button onClick={() => onNavigate('imports')}>Go to imports</Button>}
            />
          )}
        </Panel>
      </div>
    );
  }

  const records = section === 'events' ? state.eventRecords : section === 'marketplace' ? state.marketplaceListings : state.savedItems;
  return (
    <div className="sections-layout">
      <Panel>
        <h2>{title}</h2>
        <p className="muted">Records imported from this archive section appear here.</p>
        <Badge>{records.length.toLocaleString()} loaded</Badge>
      </Panel>
      <Panel>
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
            title={'No ' + title.toLowerCase() + ' found'}
            description="This backup may not include any, or these records have not been imported yet."
            action={<Button onClick={() => onNavigate('imports')}>Go to imports</Button>}
          />
        )}
      </Panel>
    </div>
  );
}

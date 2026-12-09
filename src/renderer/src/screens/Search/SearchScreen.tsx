import { useState } from 'react';
import type { ArchiveModel } from '../../state/useArchive';
import { useSearch } from '../../state/useSearch';
import { dateText } from '../shared';
import { Search, Sparkles, Image as ImageIcon, BrainCircuit } from 'lucide-react';
import { Badge, Button, EmptyState, Field, Panel, ProgressBar } from '../../ui/components/Primitives';

type SearchTab = 'everything' | 'meaning' | 'pictures' | 'ask';

const searchableSections = [
  'messages',
  'posts',
  'comments',
  'likes_and_reactions',
  'photos_and_videos',
  'friends',
  'groups',
  'events',
  'marketplace',
  'saved_items'
] as const;

export function SearchScreen({ model }: { model: ArchiveModel }) {
  const searchState = useSearch(model);
  const [tab, setTab] = useState<SearchTab>('everything');
  const isMeaningReady = model.semanticSearchStatus?.enabled && model.semanticSearchStatus.phase === 'ready';
  const isPicturesReady = model.visualSearchStatus?.enabled && model.visualSearchStatus.phase === 'ready';
  const dateRangeValid = !model.searchDateFrom || !model.searchDateTo || model.searchDateFrom <= model.searchDateTo;
  const activeMode = tab === 'meaning' ? 'semantic' : tab === 'pictures' ? 'visual' : model.searchMode === 'fuzzy' ? 'fuzzy' : 'exact';
  const canRunSearch = Boolean(model.searchQuery.trim()) && dateRangeValid
    && (tab !== 'meaning' || Boolean(isMeaningReady))
    && (tab !== 'pictures' || Boolean(isPicturesReady));

  const run = (mode: 'exact' | 'fuzzy' | 'semantic' | 'visual') => {
    model.setSearchMode(mode);
    void model.runArchiveSearch(1, { mode });
  };

  const changeTab = (next: SearchTab) => {
    setTab(next);
    if (next === 'everything') model.setSearchMode('exact');
    if (next === 'meaning') model.setSearchMode('semantic');
    if (next === 'pictures') model.setSearchMode('visual');
  };

  if (!model.inspection) return <EmptyState title="Open a backup to search" />;

  return (
    <div className="search-screen screen-stack">
      <Panel className="search-hero">
        <span className="eyebrow">SEARCH YOUR HISTORY</span>
        <h2>Find something from your archive.</h2>
        <Field
          className="search-large"
          label="Search your archive"
          value={model.searchQuery}
          onChange={model.setSearchQuery}
          placeholder="Search messages, people, photos, places…"
          onKeyDown={event => {
            if (event.key === 'Enter' && canRunSearch) run(activeMode);
          }}
        />
        <div className="search-controls">
          <label>
            <span className="sr-only">Search mode</span>
            <select
              aria-label="Search mode"
              value={model.searchMode === 'semantic' || model.searchMode === 'visual' ? 'exact' : model.searchMode}
              onChange={event => {
                const mode = event.currentTarget.value as 'exact' | 'fuzzy';
                changeTab('everything');
                model.setSearchMode(mode);
              }}
            >
              <option value="exact">Exact match</option>
              <option value="fuzzy">Fuzzy match</option>
            </select>
          </label>
          <label>
            <span className="sr-only">Search section</span>
            <select
              aria-label="Search section"
              value={model.searchSection}
              onChange={event => model.setSearchSection(event.currentTarget.value)}
            >
              <option value="all">All sections</option>
              {searchableSections.map(value => (
                <option key={value} value={value}>{value.replaceAll('_', ' ')}</option>
              ))}
            </select>
          </label>
          <Button
            variant="primary"
            leading={<Search />}
            loading={searchState.isSearching}
            disabled={!canRunSearch}
            onClick={() => run(activeMode)}
          >
            Search
          </Button>
        </div>
        <div className="search-date-range">
          <Field
            label="From date"
            type="date"
            value={model.searchDateFrom}
            onChange={model.setSearchDateFrom}
          />
          <Field
            label="To date"
            type="date"
            value={model.searchDateTo}
            onChange={model.setSearchDateTo}
          />
          {!dateRangeValid && <span className="field-error" role="alert">The start date must be before the end date.</span>}
          <Button
            size="small"
            variant="ghost"
            disabled={!model.searchDateFrom && !model.searchDateTo}
            onClick={() => {
              model.setSearchDateFrom('');
              model.setSearchDateTo('');
            }}
          >
            Clear dates
          </Button>
        </div>
      </Panel>

      <div className="segmented-control search-tabs" role="tablist" aria-label="Search type">
        <button type="button" role="tab" aria-selected={tab === 'everything'} className={tab === 'everything' ? 'is-active' : ''} onClick={() => changeTab('everything')}>Everything</button>
        <button type="button" role="tab" aria-selected={tab === 'meaning'} className={tab === 'meaning' ? 'is-active' : ''} onClick={() => changeTab('meaning')}>Similar meaning</button>
        <button type="button" role="tab" aria-selected={tab === 'pictures'} className={tab === 'pictures' ? 'is-active' : ''} onClick={() => changeTab('pictures')}>Pictures</button>
        <button type="button" role="tab" aria-selected={tab === 'ask'} className={tab === 'ask' ? 'is-active' : ''} onClick={() => changeTab('ask')}>Ask</button>
      </div>

      {tab === 'meaning' && !isMeaningReady && (
        <Panel className="search-opt-in">
          <div className="panel-heading">
            <span className="ai-mark"><BrainCircuit /></span>
            <div><h3>Similar-meaning search</h3><span>Find records that express the same idea, even when they use different words.</span></div>
          </div>
          {model.semanticSearchStatus?.enabled ? (
            <>
              <Badge tone={model.semanticSearchStatus.phase === 'error' ? 'danger' : 'info'}>{model.semanticSearchStatus.phase}</Badge>
              {model.semanticSearchStatus.progressPercent !== null && <ProgressBar value={model.semanticSearchStatus.progressPercent ?? 0} label="Semantic index progress" />}
              {model.semanticSearchStatus.phase === 'error'
                ? <Button variant="primary" loading={model.isUpdatingSemanticSearch} onClick={() => void model.retrySemanticIndexing()}>Retry setup</Button>
                : <p>Preparing the local search index. Nothing is sent over the internet.</p>}
            </>
          ) : (
            <>
              <p>This feature uses a local model and index. It starts only after you enable it.</p>
              <Button variant="primary" loading={model.isUpdatingSemanticSearch} onClick={() => void model.updateSemanticSearchSetting(true)}>Turn on similar-meaning search</Button>
            </>
          )}
        </Panel>
      )}

      {tab === 'pictures' && !isPicturesReady && (
        <Panel className="search-opt-in">
          <div className="panel-heading">
            <span className="ai-mark"><ImageIcon /></span>
            <div><h3>Picture search</h3><span>Find photos by visual similarity instead of file names alone.</span></div>
          </div>
          {model.visualSearchStatus?.enabled ? (
            <>
              <Badge tone={model.visualSearchStatus.phase === 'error' ? 'danger' : 'info'}>{model.visualSearchStatus.phase}</Badge>
              {model.visualSearchStatus.progressPercent !== null && <ProgressBar value={model.visualSearchStatus.progressPercent ?? 0} label="Picture index progress" />}
              {model.visualSearchStatus.phase === 'error'
                ? <Button variant="primary" loading={model.isUpdatingVisualSearch} onClick={() => void model.retryVisualSearchIndexing()}>Retry setup</Button>
                : <p>Preparing the local picture index. Nothing is sent over the internet.</p>}
            </>
          ) : (
            <>
              <p>This feature uses a local model and index. It starts only after you enable it.</p>
              <Button variant="primary" loading={model.isUpdatingVisualSearch} onClick={() => void model.updateVisualSearchSetting(true)}>Turn on picture search</Button>
            </>
          )}
        </Panel>
      )}

      {(tab === 'everything' || (tab === 'meaning' && isMeaningReady) || (tab === 'pictures' && isPicturesReady)) && (
        <div className="search-results">
          {searchState.searchResults.map(result => (
            <Panel level={1} className="search-result" key={result.id}>
              <div>
                <div className="result-heading">
                  <strong>{result.title ?? result.recordType}</strong>
                  <Badge>{result.sectionKey.replaceAll('_', ' ')}</Badge>
                </div>
                <p dir="auto">{result.body ?? ''}</p>
                <small><bdi dir="ltr">{result.sourcePath}</bdi> · {dateText(result.dateRaw)}</small>
              </div>
              <Button size="small" variant="ghost" onClick={() => void model.openArchiveSearchResult(result)}>Open</Button>
            </Panel>
          ))}
          {!searchState.searchResults.length && searchState.searchedQuery !== null && (
            <EmptyState title="No matches found" description="Try fewer words, another search mode, or a wider date range." />
          )}
          {tab === 'pictures' && isPicturesReady && searchState.searchResults.length === 0 && (
            <EmptyState title="No similar pictures found" description="Try a different image query or open the Media library." />
          )}
        </div>
      )}

      {tab === 'ask' && (
        <Panel className="assistant-panel">
          <div className="panel-heading">
            <span className="ai-mark"><Sparkles /></span>
            <div><h3>Ask your archive</h3><span>Answers use only your backup on this PC.</span></div>
          </div>
          {model.assistantConversation.map((turn, index) => (
            <div key={index} className="assistant-turn">
              <div className="user-bubble">{turn.question}</div>
              <div className="assistant-answer">{turn.response.answer}</div>
              {turn.response.citations.map((citation, i) => (
                <button className="citation-chip" key={i} onClick={() => void model.openAssistantSource(citation)}>
                  {citation.sourcePath}
                </button>
              ))}
            </div>
          ))}
          {!model.aiAssistantStatus?.enabled ? (
            <Button variant="primary" loading={model.isUpdatingAiAssistant} onClick={() => void model.updateAiAssistantSetting(true)}>Turn on assistant</Button>
          ) : (
            <>
              <Field
                label="Ask a question about your archive"
                value={model.assistantQuestion}
                onChange={model.setAssistantQuestion}
                placeholder="Ask anything about your archive"
                onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey) void model.askArchiveAssistant(); }}
              />
              <Button variant="primary" loading={model.isAskingAssistant} disabled={!model.assistantQuestion.trim()} onClick={() => void model.askArchiveAssistant()}>Ask</Button>
            </>
          )}
        </Panel>
      )}
    </div>
  );
}

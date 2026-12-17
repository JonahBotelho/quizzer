/** Searchable, filterable bank library supporting list and compact card views. */
import { useMemo, useState, type Ref } from 'react';
import { Check, LayoutGrid, List, Minus, Search, Trash2, X } from 'lucide-react';

import { filterBanks, type BankFilter } from '../core/bankFilter';
import type { Bank } from '../core/types';
import { number, t } from '../i18n';
import { BankIcon } from './BankIcon';
import { GeneratedDownload } from './GeneratedDownload';

export type BankViewMode = 'list' | 'cards';

interface Props {
  heading: Ref<HTMLHeadingElement>;
  banks: Bank[];
  selected: string[];
  removeReady: boolean;
  onSelect(bank: Bank): void;
  onSelectAll(checked: boolean): void;
  onRequestRemove(bank: Bank, trigger: HTMLButtonElement): void;
}

interface BankCardProps extends Pick<Props, 'removeReady' | 'onSelect' | 'onRequestRemove'> {
  bank: Bank;
  selected: boolean;
}

const filters: { id: BankFilter; labelKey: 'filterAll' | 'filterSample' | 'filterGenerated' | 'filterImported' }[] = [
  { id: 'all', labelKey: 'filterAll' },
  { id: 'sample', labelKey: 'filterSample' },
  { id: 'generated', labelKey: 'filterGenerated' },
  { id: 'imported', labelKey: 'filterImported' },
];

function SelectAll({ banks, selected, onSelectAll }: Pick<Props, 'banks' | 'selected' | 'onSelectAll'>) {
  const checked = selected.length === banks.length;
  const partial = !checked && selected.length > 0;

  return (
    <label className="bank-select-all" title={t('selectAllScope')}>
      {t('selectAllBanks')}
      <input
        type="checkbox"
        checked={checked}
        ref={input => {
          if (input) input.indeterminate = partial;
        }}
        onChange={event => onSelectAll(event.target.checked)}
      />
      <span className="bank-checkbox" aria-hidden="true">
        {partial && <Minus size={15} strokeWidth={3} />}
        {checked && <Check size={14} strokeWidth={3} />}
      </span>
    </label>
  );
}

function BankToolbar({
  query,
  filter,
  viewMode,
  onQueryChange,
  onFilterChange,
  onViewModeChange,
}: {
  query: string;
  filter: BankFilter;
  viewMode: BankViewMode;
  onQueryChange(value: string): void;
  onFilterChange(value: BankFilter): void;
  onViewModeChange(value: BankViewMode): void;
}) {
  return (
    <div className="bank-toolbar">
      <div className="search-field">
        <Search size={16} aria-hidden="true" />
        <input
          type="search"
          value={query}
          onChange={event => onQueryChange(event.target.value)}
          placeholder={t('searchBanksPlaceholder')}
          aria-label={t('searchBanks')}
        />
        {query && (
          <button
            type="button"
            className="search-clear"
            aria-label={t('clearSearch')}
            onClick={() => onQueryChange('')}
          >
            <X size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="bank-toolbar-controls">
        <div className="filter-pills" role="group" aria-label={t('filterBanks')}>
          {filters.map(item => (
            <button
              key={item.id}
              type="button"
              className={filter === item.id ? 'filter-pill active' : 'filter-pill'}
              aria-pressed={filter === item.id}
              onClick={() => onFilterChange(item.id)}
            >
              {t(item.labelKey)}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="view-mode-toggle"
          data-view={viewMode}
          aria-label={t(viewMode === 'list' ? 'viewCards' : 'viewList')}
          aria-pressed={viewMode === 'cards'}
          title={t(viewMode === 'list' ? 'viewCards' : 'viewList')}
          onClick={() => onViewModeChange(viewMode === 'list' ? 'cards' : 'list')}
        >
          <span className="view-mode-thumb" aria-hidden="true">
            {viewMode === 'list' ? <List size={16} /> : <LayoutGrid size={16} />}
          </span>
        </button>
      </div>
    </div>
  );
}

const typeLabels = {
  'multiple-choice': 'multipleChoiceType',
  'short-answer': 'shortAnswerType',
  mixed: 'mixedQuizType',
} as const;

function BankItem({ bank, selected, removeReady, onSelect, onRequestRemove }: BankCardProps) {
  const canRemove = !bank.sample;

  return (
    <div className={selected ? 'bank-card selected' : 'bank-card'}>
      <label className={selected ? 'bank-option selected' : 'bank-option'}>
        <input
          type="checkbox"
          name="bank"
          value={bank.id}
          checked={selected}
          onChange={() => onSelect(bank)}
        />
        <span className="bank-checkbox" aria-hidden="true">
          {selected && <Check size={14} strokeWidth={3} />}
        </span>
        <span className="bank-icon-box" aria-hidden="true">
          <BankIcon bank={bank} />
        </span>
        <span className="bank-text">
          <strong>{bank.name}</strong>
          <span>{t('questions', { count: number(bank.questions.length) })}</span>
        </span>
        <span className="bank-badges">
          <span>{t(typeLabels[bank.type ?? 'multiple-choice'])}</span>
          {bank.sample && <span className="sample-badge">{t('sample')}</span>}
          {bank.imported && (
            <span
              className={
                bank.source === 'generated' ? 'sample-badge generated' : 'sample-badge'
              }
            >
              {t(bank.source === 'generated' ? 'generatedBadge' : 'importedBadge')}
            </span>
          )}
        </span>
      </label>
      {canRemove && (
        <button
          type="button"
          className="icon-button bank-remove"
          aria-label={t('removeBank', { name: bank.name })}
          aria-haspopup="dialog"
          disabled={!removeReady}
          onClick={event => onRequestRemove(bank, event.currentTarget)}
        >
          <Trash2 size={17} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export function BankPicker(props: Props) {
  const { heading, banks, selected, removeReady, onSelect, onRequestRemove } = props;
  const [toolsOpen, setToolsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<BankFilter>('all');
  const [viewMode, setViewMode] = useState<BankViewMode>('list');
  const visibleBanks = useMemo(() => filterBanks(banks, query, filter), [banks, query, filter]);

  return (
    <section className="bank-library" aria-labelledby="banks-heading">
      <div className="library-heading" data-tools={toolsOpen}>
        <h2 id="banks-heading" ref={heading} tabIndex={-1} aria-label={t('chooseBank')}>
          {t('bankTitle')}
        </h2>
        <SelectAll {...props} />
        <button className="icon-button bank-tools" data-filtered={!!query || filter !== 'all'} aria-expanded={toolsOpen}
          aria-label={t('bankTools')} onClick={() => setToolsOpen(!toolsOpen)}>
          <Search size={19} />
        </button>
        <BankToolbar
          query={query}
          filter={filter}
          viewMode={viewMode}
          onQueryChange={setQuery}
          onFilterChange={setFilter}
          onViewModeChange={setViewMode}
        />
      </div>
      {visibleBanks.length > 0 ? (
        <div
          className={viewMode === 'cards' ? 'bank-grid cards' : 'bank-grid list'}
          role="group"
          aria-labelledby="banks-heading"
        >
          {visibleBanks.map(bank => (
            <BankItem
              key={bank.id}
              bank={bank}
              selected={selected.includes(bank.id)}
              removeReady={removeReady}
              onSelect={onSelect}
              onRequestRemove={onRequestRemove}
            />
          ))}
        </div>
      ) : (
        <div className="bank-empty-filter" role="status">
          <p>{t('noMatchingBanks')}</p>
          <button
            type="button"
            className="button secondary small"
            onClick={() => {
              setQuery('');
              setFilter('all');
            }}
          >
            {t('resetFilters')}
          </button>
        </div>
      )}
      {banks
        .filter(bank => selected.includes(bank.id) && bank.source === 'generated')
        .map(bank => (
          <GeneratedDownload key={bank.id} bank={bank} />
        ))}
    </section>
  );
}

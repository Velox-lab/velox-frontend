import { useState, type KeyboardEvent } from 'react';
import { Stream } from '../../types';
import { StreamCard } from '../StreamCard/StreamCard';

type Filter = 'all' | 'incoming' | 'outgoing';

interface Props {
  streams: Stream[];
  /**
   * The connected wallet's address. Used only to tell incoming streams
   * (this wallet is the recipient) apart from outgoing ones (this wallet is
   * the sender) for the filter tabs — fetching is useStreamList's job, not
   * this component's.
   */
  walletAddress: string;
  isLoading?: boolean;
  onStreamSelect?: (streamId: string) => void;
  assetCode?: string;
}

const FILTER_LABEL: Record<Filter, string> = {
  all: 'All',
  incoming: 'Incoming',
  outgoing: 'Outgoing',
};

function matchesFilter(stream: Stream, filter: Filter, walletAddress: string): boolean {
  if (filter === 'incoming') return stream.recipient === walletAddress;
  if (filter === 'outgoing') return stream.sender === walletAddress;
  return true;
}

/**
 * StreamDashboard — all of a wallet's streams, filterable by direction.
 *
 * Renders only: takes the streams it shows as a prop (pairs with
 * useStreamList) rather than fetching them itself, same split as every
 * other list in this library. Composed from StreamCard, not a second
 * rendering of the same fields.
 */
export function StreamDashboard({
  streams,
  walletAddress,
  isLoading = false,
  onStreamSelect,
  assetCode,
}: Props) {
  const [filter, setFilter] = useState<Filter>('all');

  const filteredStreams = streams.filter((stream) =>
    matchesFilter(stream, filter, walletAddress)
  );

  return (
    <div className="velox-stream-dashboard">
      <div className="velox-stream-dashboard__filters" role="tablist" aria-label="Filter streams">
        {(Object.keys(FILTER_LABEL) as Filter[]).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={filter === key}
            className={
              filter === key
                ? 'velox-stream-dashboard__filter velox-stream-dashboard__filter--active'
                : 'velox-stream-dashboard__filter'
            }
            onClick={() => setFilter(key)}
          >
            {FILTER_LABEL[key]}
          </button>
        ))}
      </div>

      {isLoading ? (
        <div className="velox-stream-dashboard__loading">Loading streams…</div>
      ) : filteredStreams.length === 0 ? (
        <div className="velox-stream-dashboard__empty">No streams</div>
      ) : (
        <div className="velox-stream-dashboard__list">
          {filteredStreams.map((stream) => (
            <div
              key={stream.streamId}
              // StreamCard already has its own aria-label of "Stream {id}" —
              // a distinct label here avoids two elements sharing one
              // accessible name.
              aria-label={`Stream item ${stream.streamId}`}
              className={
                onStreamSelect
                  ? 'velox-stream-dashboard__item velox-stream-dashboard__item--selectable'
                  : 'velox-stream-dashboard__item'
              }
              {...(onStreamSelect
                ? {
                    role: 'button',
                    tabIndex: 0,
                    onClick: () => onStreamSelect(stream.streamId),
                    onKeyDown: (e: KeyboardEvent) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onStreamSelect(stream.streamId);
                      }
                    },
                  }
                : {})}
            >
              <StreamCard stream={stream} assetCode={assetCode} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

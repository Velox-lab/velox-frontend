import { render, screen, fireEvent } from '@testing-library/react';
import { StreamDashboard } from './StreamDashboard';
import { Stream } from '../../types';

const WALLET = 'GWALLET0000000000000000000000000000000000000000000000000';
const OTHER = 'GOTHER00000000000000000000000000000000000000000000000000';

function makeStream(overrides: Partial<Stream> = {}): Stream {
  return {
    streamId: 'CSTREAM000000000000000000000000000000000000000000000000',
    sender: WALLET,
    recipient: OTHER,
    token: 'CTOKEN0000000000000000000000000000000000000000000000000',
    ratePerSecond: 10n,
    startTime: 1000,
    endTime: 1100,
    totalFunded: 1000n,
    totalWithdrawn: 250n,
    status: 'active',
    ...overrides,
  };
}

describe('StreamDashboard', () => {
  it('shows a loading state and nothing else while loading', () => {
    render(<StreamDashboard streams={[]} walletAddress={WALLET} isLoading />);
    expect(screen.getByText(/loading streams/i)).toBeInTheDocument();
  });

  it('shows an empty state when there are no streams and not loading', () => {
    render(<StreamDashboard streams={[]} walletAddress={WALLET} />);
    expect(screen.getByText(/no streams/i)).toBeInTheDocument();
  });

  it('renders a StreamCard for every stream by default', () => {
    render(
      <StreamDashboard
        streams={[
          makeStream({ streamId: 'a', sender: WALLET, recipient: OTHER }),
          makeStream({ streamId: 'b', sender: OTHER, recipient: WALLET }),
        ]}
        walletAddress={WALLET}
      />
    );

    expect(screen.getByLabelText('Stream item a')).toBeInTheDocument();
    expect(screen.getByLabelText('Stream item b')).toBeInTheDocument();
  });

  it('filters to only incoming streams (this wallet is the recipient)', () => {
    render(
      <StreamDashboard
        streams={[
          makeStream({ streamId: 'incoming', sender: OTHER, recipient: WALLET }),
          makeStream({ streamId: 'outgoing', sender: WALLET, recipient: OTHER }),
        ]}
        walletAddress={WALLET}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Incoming' }));

    expect(screen.getByLabelText('Stream item incoming')).toBeInTheDocument();
    expect(screen.queryByLabelText('Stream item outgoing')).not.toBeInTheDocument();
  });

  it('filters to only outgoing streams (this wallet is the sender)', () => {
    render(
      <StreamDashboard
        streams={[
          makeStream({ streamId: 'incoming', sender: OTHER, recipient: WALLET }),
          makeStream({ streamId: 'outgoing', sender: WALLET, recipient: OTHER }),
        ]}
        walletAddress={WALLET}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Outgoing' }));

    expect(screen.getByLabelText('Stream item outgoing')).toBeInTheDocument();
    expect(screen.queryByLabelText('Stream item incoming')).not.toBeInTheDocument();
  });

  it('shows the empty state when a filter matches nothing', () => {
    render(
      <StreamDashboard
        streams={[makeStream({ streamId: 'outgoing', sender: WALLET, recipient: OTHER })]}
        walletAddress={WALLET}
      />
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Incoming' }));

    expect(screen.getByText(/no streams/i)).toBeInTheDocument();
  });

  it('calls onStreamSelect with the streamId when a stream is clicked', () => {
    const onStreamSelect = jest.fn();
    render(
      <StreamDashboard
        streams={[makeStream({ streamId: 'a' })]}
        walletAddress={WALLET}
        onStreamSelect={onStreamSelect}
      />
    );

    fireEvent.click(screen.getByLabelText('Stream item a'));

    expect(onStreamSelect).toHaveBeenCalledWith('a');
  });

  it('selects a stream via the keyboard (Enter) when onStreamSelect is provided', () => {
    const onStreamSelect = jest.fn();
    render(
      <StreamDashboard
        streams={[makeStream({ streamId: 'a' })]}
        walletAddress={WALLET}
        onStreamSelect={onStreamSelect}
      />
    );

    fireEvent.keyDown(screen.getByLabelText('Stream item a'), { key: 'Enter' });

    expect(onStreamSelect).toHaveBeenCalledWith('a');
  });

  it('does not give stream items an interactive role when onStreamSelect is not provided', () => {
    render(<StreamDashboard streams={[makeStream({ streamId: 'a' })]} walletAddress={WALLET} />);
    expect(screen.getByLabelText('Stream item a')).not.toHaveAttribute('role');
  });
});

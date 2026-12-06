import type { Meta, StoryObj } from '@storybook/react';
import { StreamDashboard } from './StreamDashboard';
import { Stream } from '../../types';

const WALLET = 'GCKFBEIYTKP73W7KKWE7W5TLIWVZKBZ5I6TAWNBDWTSNUZPQOAA2VUQX';
const OTHER = 'GDQNY3PBOJOKYZSRMK2S7LHHGWZIUISD4QORETLMXEWXBI7KFZZMKTL3';

function makeStream(overrides: Partial<Stream>): Stream {
  return {
    streamId: 'CSTREAM00000000000000000000000000000000000000000000000000',
    sender: WALLET,
    recipient: OTHER,
    token: 'CTOKEN00000000000000000000000000000000000000000000000000',
    ratePerSecond: 100_0000n,
    startTime: 1_700_000_000,
    endTime: 1_700_100_000,
    totalFunded: 100_0000000n,
    totalWithdrawn: 25_0000000n,
    status: 'active',
    ...overrides,
  };
}

const meta: Meta<typeof StreamDashboard> = {
  title: 'Components/StreamDashboard',
  component: StreamDashboard,
  args: {
    walletAddress: WALLET,
    assetCode: 'USDC',
  },
};

export default meta;
type Story = StoryObj<typeof StreamDashboard>;

export const Default: Story = {
  args: {
    streams: [
      makeStream({ streamId: 'a', sender: WALLET, recipient: OTHER, status: 'active' }),
      makeStream({ streamId: 'b', sender: OTHER, recipient: WALLET, status: 'active' }),
      makeStream({ streamId: 'c', sender: WALLET, recipient: OTHER, status: 'cancelled' }),
    ],
  },
};

export const Loading: Story = {
  args: {
    streams: [],
    isLoading: true,
  },
};

export const Empty: Story = {
  args: {
    streams: [],
  },
};

export const Selectable: Story = {
  args: {
    streams: [
      makeStream({ streamId: 'a', sender: WALLET, recipient: OTHER }),
      makeStream({ streamId: 'b', sender: OTHER, recipient: WALLET }),
    ],
    onStreamSelect: (streamId: string) => console.log('selected', streamId),
  },
};

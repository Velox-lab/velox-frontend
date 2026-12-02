import type { Meta, StoryObj } from '@storybook/react';
import { CreateStreamForm } from './CreateStreamForm';
import { VeloxClient } from '../../client/VeloxClient';

/**
 * A stub client for Storybook: createStream resolves after a short delay so
 * the submitting state is visible, without needing a live network or wallet.
 */
const stubClient = {
  createStream: async () => {
    await new Promise((resolve) => setTimeout(resolve, 600));
    return 'CSTREAM00000000000000000000000000000000000000000000000000';
  },
} as unknown as VeloxClient;

const meta: Meta<typeof CreateStreamForm> = {
  title: 'Components/CreateStreamForm',
  component: CreateStreamForm,
  args: {
    client: stubClient,
    senderPublicKey: 'GCKFBEIYTKP73W7KKWE7W5TLIWVZKBZ5I6TAWNBDWTSNUZPQOAA2VUQX',
  },
};

export default meta;
type Story = StoryObj<typeof CreateStreamForm>;

export const Default: Story = {};

export const WithDefaultToken: Story = {
  args: {
    defaultToken: 'CTOKEN00000000000000000000000000000000000000000000000000',
  },
};

export const DarkTheme: Story = {
  args: {
    theme: 'dark',
  },
};

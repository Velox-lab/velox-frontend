import { renderHook, act, waitFor } from '@testing-library/react';
import { useCreateStream } from './useCreateStream';
import { VeloxClient } from '../client/VeloxClient';
import { CreateStreamParams } from '../types';

const SENDER = 'G_SENDER';

function makeClient(): jest.Mocked<Pick<VeloxClient, 'createStream'>> {
  return {
    createStream: jest.fn(),
  };
}

function makeParams(): CreateStreamParams {
  return {
    recipient: 'G_RECIPIENT',
    token: 'C_TOKEN',
    ratePerSecond: 10n,
    startTime: 1000,
    endTime: 2000,
    totalFunded: 10_000n,
  };
}

describe('useCreateStream', () => {
  it('starts with no error and not submitting', () => {
    const client = makeClient();
    const { result } = renderHook(() => useCreateStream(client as unknown as VeloxClient));

    expect(result.current.isSubmitting).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('createStream() calls client.createStream and returns the stream id', async () => {
    const client = makeClient();
    client.createStream.mockResolvedValue('C_NEW_STREAM');
    const { result } = renderHook(() => useCreateStream(client as unknown as VeloxClient));

    let streamId: string | null = null;
    await act(async () => {
      streamId = await result.current.createStream(SENDER, makeParams());
    });

    expect(client.createStream).toHaveBeenCalledWith(SENDER, makeParams());
    expect(streamId).toBe('C_NEW_STREAM');
    expect(result.current.error).toBeNull();
    expect(result.current.isSubmitting).toBe(false);
  });

  it('sets isSubmitting while the call is in flight', async () => {
    const client = makeClient();
    let resolve!: (value: string) => void;
    client.createStream.mockReturnValue(new Promise((r) => (resolve = r)));
    const { result } = renderHook(() => useCreateStream(client as unknown as VeloxClient));

    let submitPromise!: Promise<string | null>;
    act(() => {
      submitPromise = result.current.createStream(SENDER, makeParams());
    });

    await waitFor(() => expect(result.current.isSubmitting).toBe(true));

    await act(async () => {
      resolve('C_NEW_STREAM');
      await submitPromise;
    });

    expect(result.current.isSubmitting).toBe(false);
  });

  it('sets an error and returns null on failure', async () => {
    const client = makeClient();
    client.createStream.mockRejectedValue(new Error('insufficient balance'));
    const { result } = renderHook(() => useCreateStream(client as unknown as VeloxClient));

    let streamId: string | null = 'unset';
    await act(async () => {
      streamId = await result.current.createStream(SENDER, makeParams());
    });

    expect(streamId).toBeNull();
    expect(result.current.error).toBe('insufficient balance');
    expect(result.current.isSubmitting).toBe(false);
  });
});

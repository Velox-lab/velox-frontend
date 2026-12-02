import { useState, useCallback } from 'react';
import { CreateStreamParams } from '../types';
import { VeloxClient } from '../client/VeloxClient';

/**
 * useCreateStream — submits a new payment stream via VeloxClient.
 *
 * Components call createStream() — they never call VeloxClient directly.
 * Unlike useStream, this hook has no subject to fetch on mount: there is no
 * stream yet until the submission succeeds.
 */
export function useCreateStream(client: VeloxClient) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createStream = useCallback(
    async (senderPublicKey: string, params: CreateStreamParams): Promise<string | null> => {
      setIsSubmitting(true);
      setError(null);

      try {
        const streamId = await client.createStream(senderPublicKey, params);
        return streamId;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create stream');
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    [client]
  );

  return {
    isSubmitting,
    error,
    createStream,
  };
}

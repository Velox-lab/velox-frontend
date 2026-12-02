import { useState, useEffect, FormEvent } from 'react';
import { StrKey } from '@stellar/stellar-sdk';
import { VeloxClient } from '../../client/VeloxClient';
import { useCreateStream } from '../../hooks/useCreateStream';

interface Props {
  client: VeloxClient;
  /** The connected wallet's public key — the stream's sender. */
  senderPublicKey: string;
  onSuccess?: (streamId: string) => void;
  onError?: (error: string) => void;
  /** Pre-fills the token field, e.g. a USDC contract address. */
  defaultToken?: string;
  theme?: 'light' | 'dark';
}

interface FormState {
  recipient: string;
  token: string;
  ratePerSecond: string;
  startTime: string;
  endTime: string;
  totalFunded: string;
}

const EMPTY_STATE = (defaultToken?: string): FormState => ({
  recipient: '',
  token: defaultToken ?? '',
  ratePerSecond: '',
  startTime: '',
  endTime: '',
  totalFunded: '',
});

/** Validate the form, returning the first field error found or null if it's all valid. */
function validate(form: FormState): string | null {
  if (!StrKey.isValidEd25519PublicKey(form.recipient)) {
    return 'Recipient must be a valid Stellar address';
  }
  if (!StrKey.isValidContract(form.token) && !StrKey.isValidEd25519PublicKey(form.token)) {
    return 'Token must be a valid asset contract address';
  }
  if (!isPositiveInteger(form.ratePerSecond)) {
    return 'Rate per second must be a positive whole number';
  }
  if (!isPositiveInteger(form.totalFunded)) {
    return 'Total funded must be a positive whole number';
  }
  const startTime = Date.parse(form.startTime);
  const endTime = Date.parse(form.endTime);
  if (Number.isNaN(startTime) || Number.isNaN(endTime)) {
    return 'Start and end time are required';
  }
  if (endTime <= startTime) {
    return 'End time must be after start time';
  }
  return null;
}

function isPositiveInteger(value: string): boolean {
  return /^[0-9]+$/.test(value) && value !== '0' && !value.startsWith('0');
}

/**
 * CreateStreamForm — collects the inputs for a new payment stream and
 * submits it via useCreateStream. Renders its own form (unlike the library's
 * pure display components) because it owns one piece of local state no
 * parent needs: the in-progress, not-yet-submitted field values.
 */
export function CreateStreamForm({
  client,
  senderPublicKey,
  onSuccess,
  onError,
  defaultToken,
  theme,
}: Props) {
  const [form, setForm] = useState<FormState>(EMPTY_STATE(defaultToken));
  const [validationError, setValidationError] = useState<string | null>(null);
  const { isSubmitting, error: submitError, createStream } = useCreateStream(client);

  // createStream() resolves before the hook's setError() re-render lands, so
  // reading submitError right after the await would see the stale (null)
  // value from the render that started the submission. Reacting to the
  // state change here instead of inline in handleSubmit avoids that.
  useEffect(() => {
    if (submitError) {
      onError?.(submitError);
    }
  }, [submitError, onError]);

  const field =
    (key: keyof FormState) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    const validationMessage = validate(form);
    setValidationError(validationMessage);
    if (validationMessage) {
      onError?.(validationMessage);
      return;
    }

    const streamId = await createStream(senderPublicKey, {
      recipient: form.recipient,
      token: form.token,
      ratePerSecond: BigInt(form.ratePerSecond),
      startTime: Math.floor(Date.parse(form.startTime) / 1000),
      endTime: Math.floor(Date.parse(form.endTime) / 1000),
      totalFunded: BigInt(form.totalFunded),
    });

    if (streamId) {
      setForm(EMPTY_STATE(defaultToken));
      onSuccess?.(streamId);
    }
  };

  const displayedError = validationError ?? submitError;

  return (
    <form
      className="velox-create-stream-form"
      data-theme={theme}
      aria-label="Create a payment stream"
      onSubmit={handleSubmit}
    >
      <div className="velox-create-stream-form__field">
        <label htmlFor="velox-csf-recipient">Recipient</label>
        <input
          id="velox-csf-recipient"
          value={form.recipient}
          onChange={field('recipient')}
          placeholder="GABC...WXYZ"
        />
      </div>

      <div className="velox-create-stream-form__field">
        <label htmlFor="velox-csf-token">Token</label>
        <input id="velox-csf-token" value={form.token} onChange={field('token')} />
      </div>

      <div className="velox-create-stream-form__field">
        <label htmlFor="velox-csf-rate">Rate per second</label>
        <input id="velox-csf-rate" value={form.ratePerSecond} onChange={field('ratePerSecond')} />
      </div>

      <div className="velox-create-stream-form__field">
        <label htmlFor="velox-csf-total">Total funded</label>
        <input id="velox-csf-total" value={form.totalFunded} onChange={field('totalFunded')} />
      </div>

      <div className="velox-create-stream-form__field">
        <label htmlFor="velox-csf-start">Start time</label>
        <input
          id="velox-csf-start"
          type="datetime-local"
          value={form.startTime}
          onChange={field('startTime')}
        />
      </div>

      <div className="velox-create-stream-form__field">
        <label htmlFor="velox-csf-end">End time</label>
        <input
          id="velox-csf-end"
          type="datetime-local"
          value={form.endTime}
          onChange={field('endTime')}
        />
      </div>

      {displayedError && (
        <p className="velox-create-stream-form__error" role="alert">
          {displayedError}
        </p>
      )}

      <button type="submit" disabled={isSubmitting}>
        {isSubmitting ? 'Creating stream…' : 'Create stream'}
      </button>
    </form>
  );
}

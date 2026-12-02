import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import * as StellarSdk from '@stellar/stellar-sdk';
import { CreateStreamForm } from './CreateStreamForm';
import { VeloxClient } from '../../client/VeloxClient';

const SENDER = StellarSdk.Keypair.random().publicKey();
const RECIPIENT = StellarSdk.Keypair.random().publicKey();
const TOKEN = StellarSdk.StrKey.encodeContract(Buffer.alloc(32, 4));
const NEW_STREAM_ID = StellarSdk.StrKey.encodeContract(Buffer.alloc(32, 20));

function makeClient(): jest.Mocked<Pick<VeloxClient, 'createStream'>> {
  return { createStream: jest.fn() };
}

function fillValidForm() {
  fireEvent.change(screen.getByLabelText('Recipient'), { target: { value: RECIPIENT } });
  fireEvent.change(screen.getByLabelText('Token'), { target: { value: TOKEN } });
  fireEvent.change(screen.getByLabelText('Rate per second'), { target: { value: '10' } });
  fireEvent.change(screen.getByLabelText('Total funded'), { target: { value: '10000' } });
  fireEvent.change(screen.getByLabelText('Start time'), {
    target: { value: '2024-01-01T00:00' },
  });
  fireEvent.change(screen.getByLabelText('End time'), {
    target: { value: '2024-01-02T00:00' },
  });
}

describe('CreateStreamForm', () => {
  it('pre-fills the token field from defaultToken', () => {
    const client = makeClient();
    render(
      <CreateStreamForm
        client={client as unknown as VeloxClient}
        senderPublicKey={SENDER}
        defaultToken={TOKEN}
      />
    );

    expect(screen.getByLabelText('Token')).toHaveValue(TOKEN);
  });

  it('submits valid input via createStream and calls onSuccess', async () => {
    const client = makeClient();
    client.createStream.mockResolvedValue(NEW_STREAM_ID);
    const onSuccess = jest.fn();

    render(
      <CreateStreamForm
        client={client as unknown as VeloxClient}
        senderPublicKey={SENDER}
        onSuccess={onSuccess}
      />
    );

    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: /create stream/i }));
    await waitFor(() => expect(onSuccess).toHaveBeenCalledWith(NEW_STREAM_ID));

    expect(client.createStream).toHaveBeenCalledWith(SENDER, {
      recipient: RECIPIENT,
      token: TOKEN,
      ratePerSecond: 10n,
      startTime: Math.floor(Date.parse('2024-01-01T00:00') / 1000),
      endTime: Math.floor(Date.parse('2024-01-02T00:00') / 1000),
      totalFunded: 10_000n,
    });
  });

  it('clears the form back to defaults after a successful submission', async () => {
    const client = makeClient();
    client.createStream.mockResolvedValue(NEW_STREAM_ID);

    render(
      <CreateStreamForm client={client as unknown as VeloxClient} senderPublicKey={SENDER} />
    );

    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: /create stream/i }));
    await waitFor(() => expect(screen.getByLabelText('Recipient')).toHaveValue(''));
  });

  it('rejects an invalid recipient address without calling createStream', async () => {
    const client = makeClient();
    const onError = jest.fn();

    render(
      <CreateStreamForm
        client={client as unknown as VeloxClient}
        senderPublicKey={SENDER}
        onError={onError}
      />
    );

    fillValidForm();
    fireEvent.change(screen.getByLabelText('Recipient'), { target: { value: 'not-an-address' } });
    fireEvent.click(screen.getByRole('button', { name: /create stream/i }));

    expect(client.createStream).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/valid stellar address/i);
    expect(onError).toHaveBeenCalledWith(expect.stringContaining('valid Stellar address'));
  });

  it('rejects a non-positive rate without calling createStream', () => {
    const client = makeClient();

    render(
      <CreateStreamForm client={client as unknown as VeloxClient} senderPublicKey={SENDER} />
    );

    fillValidForm();
    fireEvent.change(screen.getByLabelText('Rate per second'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: /create stream/i }));

    expect(client.createStream).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/positive whole number/i);
  });

  it('rejects an end time that is not after the start time', () => {
    const client = makeClient();

    render(
      <CreateStreamForm client={client as unknown as VeloxClient} senderPublicKey={SENDER} />
    );

    fillValidForm();
    fireEvent.change(screen.getByLabelText('End time'), {
      target: { value: '2023-12-31T00:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: /create stream/i }));

    expect(client.createStream).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent(/after start time/i);
  });

  it('shows the submit error and calls onError when createStream fails', async () => {
    const client = makeClient();
    client.createStream.mockRejectedValue(new Error('insufficient balance'));
    const onError = jest.fn();

    render(
      <CreateStreamForm
        client={client as unknown as VeloxClient}
        senderPublicKey={SENDER}
        onError={onError}
      />
    );

    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: /create stream/i }));
    await waitFor(() => expect(onError).toHaveBeenCalledWith('insufficient balance'));
    expect(screen.getByRole('alert')).toHaveTextContent('insufficient balance');
  });

  it('disables the submit button while the submission is in flight', async () => {
    const client = makeClient();
    let resolve!: (value: string) => void;
    client.createStream.mockReturnValue(new Promise((r) => (resolve = r)));

    render(
      <CreateStreamForm client={client as unknown as VeloxClient} senderPublicKey={SENDER} />
    );

    fillValidForm();
    fireEvent.click(screen.getByRole('button', { name: /create stream/i }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: /creating stream/i })).toBeDisabled()
    );

    await act(async () => {
      resolve(NEW_STREAM_ID);
    });
  });

  it('applies the theme prop as a data-theme attribute', () => {
    const client = makeClient();
    render(
      <CreateStreamForm
        client={client as unknown as VeloxClient}
        senderPublicKey={SENDER}
        theme="dark"
      />
    );

    expect(screen.getByRole('form', { name: 'Create a payment stream' })).toHaveAttribute(
      'data-theme',
      'dark'
    );
  });
});

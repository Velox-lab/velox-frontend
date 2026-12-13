# velox-frontend

[![CI](https://github.com/Velox-lab/velox-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/Velox-lab/velox-frontend/actions/workflows/ci.yml)

> React component library for building streaming and recurring payment interfaces on Stellar.

---

## What Is This?

`velox-ui` is a production-ready React component library that gives developers everything they need to build beautiful, functional payment UIs on top of the Velox protocol.

Stop building payment dashboards from scratch. Drop in a `<StreamDashboard />`, a `<CreateStreamForm />`, or a `<PaymentHistory />` and ship in hours, not days.

Every component connects natively to the Velox contracts on Stellar, handles wallet integration, and follows accessibility and responsive design standards out of the box.

---

## Why It Exists

The Velox contracts handle the on-chain logic. The scheduler handles the timing. But every developer building on Velox still needs to build their own UI — the dashboard, the forms, the transaction status, the stream visualization.

`velox-ui` removes that burden. It is the presentation layer of the Velox protocol: a well-designed, well-tested, and easily composable set of React components that any frontend developer can integrate regardless of their blockchain experience.

---

## Components

### Stream Management

#### `<CreateStreamForm />`
A form for creating a new payment stream: recipient, token, rate, total funded, and start/end time, with validation and a loading state. Submits via a `client` you provide and a `senderPublicKey` for the already-connected wallet — like every other interaction in this library, connecting the wallet itself is up to your app (see `useWallet`), not this component.

**Props:**
- `client` — a `VeloxClient` instance
- `senderPublicKey` — the connected wallet's public key, used as the stream's sender
- `onSuccess(streamId)` — callback when stream is created
- `onError(error)` — callback on failure (validation or submission)
- `defaultToken` — pre-fill the token field (e.g., a USDC contract address)
- `theme` — `light` | `dark`, forces this form's own theme regardless of the page's

---

#### `<StreamDashboard />`
Displays all of a wallet's streams as `StreamCard`s, with tabs to filter by direction.

**Props:**
- `streams` — the streams to display (pairs with `useStreamList`, which fetches them)
- `walletAddress` — not used for fetching; tells incoming streams (this wallet is the recipient) apart from outgoing ones (this wallet is the sender) for the filter tabs
- `isLoading`
- `onStreamSelect(streamId)` — callback when user selects a stream
- `assetCode`

---

#### `<StreamCard />`
A single stream summary card. Shows sender, recipient, funded vs. withdrawn amounts, rate, and current status with a progress bar. Pure render, same rule as every other component here — it takes the `Stream` object as a prop rather than fetching it itself (that's `useStream`'s job) and has no withdraw/cancel buttons built in (compose `WalletConnectButton`-style action buttons separately if you need them, driven by the same hook that gave you the stream).

**Props:**
- `stream` — the `Stream` object to render
- `assetCode` — optional display code for the stream's token (e.g. `'USDC'`); falls back to a truncated contract address if omitted, since resolving it would need a network call this component doesn't make

---

#### `<StreamProgressBar />`
A visual progress bar showing how much of a stream has been paid out vs. remaining.

**Props:**
- `streamed` — amount already streamed
- `total` — total stream amount
- `animated` — boolean, animate the fill in real time

---

#### `<WithdrawButton />`
A single-action button that calls `withdraw()` on a `PaymentStream` contract and handles loading, success, and error states.

**Props:**
- `streamId`
- `onSuccess(txHash)`
- `onError(error)`

---

### Recurring Payments

#### `<CreateRecurringPaymentForm />`
A form for setting up fixed-interval recurring payments. Validates intervals, amounts, and recipient addresses.

**Props:**
- `onSuccess(scheduleId)`
- `onError(error)`
- `supportedIntervals` — array of allowed intervals (e.g., `['weekly', 'monthly']`)

---

#### `<RecurringPaymentList />`
Lists recurring payment schedules with recipient, amount per interval, next payment time, status, and payment progress (`paymentsMade` out of `totalPayments`, or "(unlimited)" when uncapped). Pure render, same rule as every other component here — it takes the schedules it shows as a prop rather than fetching them by wallet address itself (that's `useScheduleList`'s job, paired with `VeloxClient.getSchedulesByAddress`).

**Props:**
- `schedules` — `Schedule[]`
- `isLoading` — optional; shows a loading row instead of the list
- `onScheduleSelect(scheduleId)` — optional; rows render as buttons when provided
- `assetCode` — optional display code applied to every row; falls back to a truncated token address per schedule

---

### Wallet & Network

#### `<WalletConnectButton />`
Handles Stellar wallet connection (Freighter, LOBSTR, xBull). Shows address and disconnect option when connected.

**Props:**
- `onConnect(publicKey)`
- `onDisconnect()`
- `supportedWallets` — array of wallet names to show

---

#### `<NetworkBadge />`
Displays the current Stellar network (Mainnet / Testnet) with a color-coded badge.

**Props:**
- `network` — `mainnet` | `testnet`

---

#### `<TransactionStatus />`
Shows a transaction's status — pending, submitted, confirmed, or failed — with a link to Stellar Expert once a hash exists. Pure render, same rule as every other component here — it takes the status as a prop rather than polling the network itself (tracking a transaction live until it confirms or fails is a hook's job, not built yet).

**Props:**
- `status` — `'pending' | 'submitted' | 'confirmed' | 'failed'`
- `txHash` — optional; the link only renders once a hash exists
- `network` — `'mainnet' | 'testnet'`, which Stellar Expert network to link into (defaults to `'mainnet'`)

---

### Utility

#### `<TokenAmountDisplay />`
Formats and displays a Stellar token amount with the correct decimal places and asset code.

**Props:**
- `amount` — raw amount
- `assetCode` — e.g., `USDC`, `XLM`
- `decimals`

---

#### `<AddressDisplay />`
Displays a truncated Stellar public key with a copy-to-clipboard button and optional link to Stellar Expert.

**Props:**
- `address`
- `truncate` — boolean
- `linkToExplorer` — boolean

---

## Architecture

Each component follows a strict layered pattern:

```
Component (UI only)
    └── Hook (useStream, useRecurringPayment)
            └── VeloxClient (contract calls)
                    └── @stellar/stellar-sdk
```

- Components handle **rendering only** — no business logic
- Hooks handle **state and side effects** — no JSX
- `VeloxClient` handles **contract interaction** — no UI concerns

---

## Development Principles

### Test-Driven Development (TDD)
Every component and hook is written test-first using React Testing Library and Jest. No component is merged without tests covering its key behaviors and edge cases.

```
Write a failing test → Write minimum code to pass → Refactor → Repeat
```

### SOLID Principles
- **Single Responsibility** — `<StreamCard />` renders a card. `useStream` fetches stream data. They do not cross into each other's domain.
- **Open/Closed** — Components accept `theme` and `className` props for extension without modifying internals.
- **Liskov Substitution** — Any wallet adapter can be substituted behind `WalletConnectButton` without changing its interface.
- **Interface Segregation** — Props are minimal and purposeful. No component receives props it doesn't use.
- **Dependency Inversion** — Components depend on hook abstractions, not direct SDK calls. This makes testing and mocking straightforward.

### Clean Code Standards
- Component names describe exactly what they render
- Hooks are named after what they return (`useStream`, `useClaimableBalance`)
- No business logic in JSX — handlers are extracted to hooks
- Accessibility first — all interactive elements have ARIA labels, keyboard navigation, and sufficient color contrast

---

## Tech Stack

| Tool | Purpose |
|------|---------|
| React 18 | UI framework |
| TypeScript | Type safety |
| `@stellar/stellar-sdk` | Stellar network interaction |
| `@stellar/freighter-api` | Wallet integration |
| Plain CSS (`dist/style.css`), CSS variables for theming | Styling |
| React Testing Library | Component testing |
| Jest | Test runner |
| Storybook | Component development and documentation |
| Vite | Build tooling |

---

## Getting Started

### Installation

```bash
npm install @velox-lab/velox-ui
```

### Peer Dependencies

```bash
npm install react react-dom @stellar/stellar-sdk @stellar/freighter-api
```

### Basic Usage

Import the stylesheet once, anywhere in your app (it's not injected automatically):

```ts
import '@velox-lab/velox-ui/style.css'
```

```tsx
import { VeloxClient, WalletConnectButton, useWallet, useStream } from '@velox-lab/velox-ui'

const client = new VeloxClient(
  'C...', // VeloxRegistry contract ID
  'C...', // StreamFactory contract ID
  'https://soroban-testnet.stellar.org',
  'testnet'
)

export function App() {
  const { wallet, isConnecting, connect, disconnect } = useWallet(client)
  const { stream, isLoading } = useStream('C...', wallet.publicKey ?? '', client)

  return (
    <div>
      <WalletConnectButton
        isConnected={wallet.isConnected}
        publicKey={wallet.publicKey}
        isConnecting={isConnecting}
        onConnect={connect}
        onDisconnect={disconnect}
      />
      {isLoading ? 'Loading...' : stream && <pre>{JSON.stringify(stream, null, 2)}</pre>}
    </div>
  )
}
```

`StreamDashboard` and `CreateStreamForm`, shown in earlier versions of this example, are not built yet — see the Roadmap below. All of `VeloxClient`'s writes are now implemented: `withdrawFromStream`, `cancelStream`, `cancelSchedule`, and `createStream`/`createRecurringPayment`, which deploy a new contract via `StreamFactory` and return its address (predicted from simulation before signing, since nothing else can submit a conflicting deployment in this single-user flow). `createRecurringPayment` also approves the new schedule on the token for 12 payments' worth — a judgment call, not a contract requirement, since `RecurringPayment` never re-approves itself.

---

## Styling

Every component renders with `velox-*` class names and ships fully styled out of the box once you import the stylesheet (see Basic Usage above) — no Tailwind setup required in your app, even though Tailwind is listed as a dev dependency here (it's not used by any shipped component or style; removing it is tracked separately, not done in this change).

Colors are CSS custom properties on `:root` (`--velox-color-bg`, `--velox-color-primary`, etc. — see `src/styles.css` for the full list), so you can override any of them in your own CSS without touching the library:

```css
:root {
  --velox-color-primary: #ff6b35;
}
```

Dark mode follows `prefers-color-scheme` automatically. To force a theme regardless of the OS setting, set `data-theme` on an ancestor element (e.g. `<html data-theme="dark">`):

```html
<html data-theme="dark">
```

---

## Local Development

Requires Node.js 22.12 or newer (needed by `@stellar/stellar-sdk` 17).

```bash
git clone https://github.com/Velox-lab/velox-frontend.git
cd velox-frontend
npm install
```

### Run Storybook

```bash
npm run storybook
```

### Run Tests

```bash
npm test
```

### Run Tests (single pass, no watch)

```bash
npm run test:run
```

### Build Library

```bash
npm run build
```

---

## Project Structure

```
velox-frontend/
├── src/
│   ├── components/
│   │   ├── StreamDashboard/
│   │   │   ├── StreamDashboard.tsx
│   │   │   ├── StreamDashboard.test.tsx
│   │   │   └── StreamDashboard.stories.tsx
│   │   ├── StreamCard/
│   │   ├── CreateStreamForm/
│   │   ├── WalletConnectButton/
│   │   ├── RecurringPaymentList/
│   │   └── ...
│   ├── hooks/
│   │   ├── useStream.ts
│   │   ├── useClaimableBalance.ts
│   │   ├── useRecurringPayment.ts
│   │   └── useWallet.ts
│   ├── client/
│   │   └── VeloxClient.ts
│   ├── types/
│   │   └── index.ts
│   ├── styles.css
│   └── index.ts
├── .storybook/
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## Contributing

This repository is part of the **Velox** open-source project built on the Stellar ecosystem. Contributions are welcome.

**Before you contribute:**
1. Read the [Contributing Guide](CONTRIBUTING.md)
2. Check open issues labeled `good first issue` or `help wanted`
3. Follow the TDD workflow — write your test before your implementation
4. Run the checks listed in the Contributing Guide before submitting a PR
5. One concern per PR — keep changes focused

**Looking for something to work on?** See the open issues labeled [`good first issue`](https://github.com/Velox-lab/velox-frontend/labels/good%20first%20issue) and [`help wanted`](https://github.com/Velox-lab/velox-frontend/labels/help%20wanted).

---

## Roadmap

- [x] Project scaffold and architecture design
- [x] `WalletConnectButton` component
- [x] `useWallet` hook
- [x] `VeloxClient` — contract interaction layer. Wallet connection, all reads
      (getStream, getClaimableBalance, getSchedule, getStreamsByAddress), and
      all writes (withdrawFromStream, cancelStream, pauseStream, resumeStream,
      cancelSchedule, createStream, createRecurringPayment) are done
- [x] `CreateStreamForm` component
- [x] `StreamCard` component
- [x] `StreamDashboard` component
- [x] `StreamProgressBar` component (animated)
- [x] `RecurringPaymentList` component
- [x] `TransactionStatus` component
- [x] Component styles — shipped CSS file (`dist/style.css`), CSS-variable
      theming, automatic dark mode via `prefers-color-scheme` with a
      `data-theme` override
- [x] Storybook setup and stories for all components (the 5 that exist today;
      new components should add their own story alongside their implementation)
- [ ] Full test coverage (target: 95%+) — ~86% as of this commit
- [ ] npm package publish

---

## License

MIT — free to use, modify, and build upon.

---

> The face of the Velox protocol. Clean. Accessible. Ready to ship.

# Fleet SDK Examples

Working, runnable examples for the [Fleet SDK](https://fleet-sdk.github.io/docs/) — the primary TypeScript off-chain SDK for Ergo Platform.

Every example uses `@fleet-sdk/mock-chain` so you can run them locally with no wallet, no node, and no testnet ERG required.

## Examples

| # | Topic | What you learn |
|---|-------|---------------|
| 01 | [Multi-Recipient Transaction](./01-multi-recipient/) | Send ERG to multiple addresses in one tx |
| 02 | [Token Minting & Transfer](./02-token-transfer/) | Create a custom token and send it |
| 03 | [Smart Contract Interaction](./03-contract-interaction/) | Lock ERG in a contract, then unlock it |
| 04 | [Offline Signing with Mnemonic](./04-offline-signing/) | Sign transactions without a browser wallet |
| 05 | [CLAUDE.md — AI Agent Guide](./CLAUDE.md) | Drop-in guide for AI coding agents |

## Requirements

- Node.js 18+
- npm or yarn

## Setup

```bash
git clone https://github.com/thenotespublisher/fleet-sdk-examples.git
cd fleet-sdk-examples
npm install
```

## Run Examples

```bash
# Multi-recipient transaction
npm run 01

# Token minting and transfer
npm run 02

# Smart contract interaction
npm run 03

# Offline signing with mnemonic
npm run 04
```

All examples print step-by-step output and verify correctness at the end.

## Key Concepts

**All amounts are BigInt (nanoERG)**
```typescript
const ONE_ERG = 1_000_000_000n; // note the `n`
```

**Every transaction follows the same pattern**
```typescript
new TransactionBuilder(height)
  .from(senderUtxos)
  .to([new OutputBuilder(amount, recipientAddress)])
  .sendChangeTo(senderAddress)
  .payMinFee()
  .build();
```

**MockChain for testing — no real node needed**
```typescript
const chain = new MockChain({ height: 1_000_000 });
const alice = chain.newParty("Alice");
alice.addBalance({ nanoergs: 5_000_000_000n });
```

See [CLAUDE.md](./CLAUDE.md) for the full AI agent reference guide.

## Moving to Production

When you're ready to use a real Ergo node, replace MockChain with:

```typescript
import { ErgoGraphQLProvider } from "@fleet-sdk/blockchain-providers";
const provider = new ErgoGraphQLProvider("https://gql.ergoplatform.com/");
const utxos    = await provider.getBoxesByAddress(myAddress);
const height   = await provider.getHeight();
```

## License

MIT

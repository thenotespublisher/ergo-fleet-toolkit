# CLAUDE.md — Fleet SDK AI Agent Guide

This file tells Claude (and any AI coding agent) everything it needs to build
correct Fleet SDK code from the first prompt. No rediscovery required.

---

## What Fleet SDK Is

Fleet SDK is the primary TypeScript off-chain SDK for the Ergo blockchain.
It handles transaction building, token operations, wallet key management,
and smart contract interaction — all in pure TypeScript, runnable in Node.js
or the browser.

**Key packages:**

| Package | What it does |
|---|---|
| `@fleet-sdk/core` | Transaction builder, OutputBuilder, serialization |
| `@fleet-sdk/wallet` | BIP-39 mnemonic, HD key derivation |
| `@fleet-sdk/mock-chain` | Local chain simulation for testing (no node needed) |
| `@fleet-sdk/blockchain-providers` | Connect to real Ergo nodes / Explorer API |
| `@fleet-sdk/compiler` | Compile ErgoScript contracts |

---

## Critical Rules (Never Get These Wrong)

### 1. All amounts are in nanoERG (BigInt)
```typescript
// CORRECT
const ONE_ERG = 1_000_000_000n;  // note the `n` suffix — BigInt

// WRONG — will cause type errors
const ONE_ERG = 1_000_000_000;   // regular number, will fail
```

### 2. Always use SAFE_MIN_BOX_VALUE for dust outputs
Every box on Ergo must hold at least the minimum ERG value:
```typescript
import { SAFE_MIN_BOX_VALUE } from "@fleet-sdk/core";
// Use this for token-only outputs or when sending minimum ERG
new OutputBuilder(SAFE_MIN_BOX_VALUE, recipientAddress)
```

### 3. Token IDs are hex strings (64 chars)
```typescript
const tokenId = "abc123..."; // 64 hex characters
new OutputBuilder(SAFE_MIN_BOX_VALUE, address).addTokens({ tokenId, amount: 100n });
```

### 4. MockChain for all tests — never hit a real node in tests
```typescript
import { MockChain } from "@fleet-sdk/mock-chain";
const chain = new MockChain({ height: 1_000_000 });
const alice = chain.newParty("Alice");
alice.addBalance({ nanoergs: 5_000_000_000n }); // give Alice 5 ERG
```

### 5. Token minting: token ID = first input's box ID
```typescript
const tx = new TransactionBuilder(chain.height)
  .from(alice.utxos)
  .to(
    new OutputBuilder(SAFE_MIN_BOX_VALUE, alice.address)
      .mintToken({ amount: 1000n, name: "MYTOKEN", decimals: 0, description: "" })
  )
  .sendChangeTo(alice.address)
  .payMinFee()
  .build();

const tokenId = tx.inputs[0].boxId; // ← this is the token ID
```

### 6. Compile real ErgoScript instead of hand-typing ergoTree hex
Never hardcode ergoTree hex strings by hand — a single wrong byte produces a
hard-to-debug deserialization error at execution time, not at compile time.
Always compile from ErgoScript source:
```typescript
import { compile } from "@fleet-sdk/compiler";

const ergoTree = compile("sigmaProp(true)", { network: "mainnet" }).toHex();
```

### 7. Building an unsigned tx returns `ErgoUnsignedTransaction`
When you need to pass it into `chain.execute()` or a wallet's `sign_tx()`,
convert it first — the method is `toEIP12Object()`, not `toEIP12()`:
```typescript
const unsignedTx = new TransactionBuilder(height)
  .from(inputs)
  .to(outputs)
  .sendChangeTo(changeAddress)
  .payMinFee()
  .build();

chain.execute(unsignedTx, { signers: [alice] }); // MockChain takes the tx directly
// OR, for a real wallet connector:
const eip12Tx = unsignedTx.toEIP12Object();
await ergo.sign_tx(eip12Tx);
```

---

## Standard Transaction Pattern

Every transaction follows this exact pattern:

```typescript
import { OutputBuilder, TransactionBuilder, SAFE_MIN_BOX_VALUE, RECOMMENDED_MIN_FEE_VALUE } from "@fleet-sdk/core";

const unsignedTx = new TransactionBuilder(currentHeight)
  .from(senderUtxos)                    // inputs (array of ErgoBox)
  .to([                                  // outputs (array of OutputBuilder)
    new OutputBuilder(amount, recipientAddress),
    new OutputBuilder(SAFE_MIN_BOX_VALUE, anotherAddress).addTokens({...}),
  ])
  .sendChangeTo(senderAddress)           // change output
  .payMinFee()                           // or .payFee(RECOMMENDED_MIN_FEE_VALUE)
  .build();                              // returns UnsignedTransaction
```

---

## HD Wallet Key Derivation

```typescript
import { Mnemonic, ErgoHDKey } from "@fleet-sdk/wallet";

// Generate new mnemonic
const mnemonic = Mnemonic.generate(24);

// Restore from existing mnemonic
const rootKey = await ErgoHDKey.fromMnemonic(mnemonic);

// Standard Ergo derivation path
const childKey = rootKey.derive("m/44'/429'/0'/0/0");
const address  = childKey.address.encode(); // P2PK address string
```

---

## Common Patterns

### Send ERG to multiple recipients
```typescript
new TransactionBuilder(height)
  .from(sender.utxos)
  .to([
    new OutputBuilder(1_000_000_000n, bob.address),
    new OutputBuilder(2_000_000_000n, carol.address),
  ])
  .sendChangeTo(sender.address)
  .payMinFee()
  .build();
```

### Send existing tokens
```typescript
new TransactionBuilder(height)
  .from(sender.utxos)
  .to(
    new OutputBuilder(SAFE_MIN_BOX_VALUE, recipient.address)
      .addTokens({ tokenId: "abc123...", amount: 500n })
  )
  .sendChangeTo(sender.address)
  .payMinFee()
  .build();
```

### Lock and spend a contract box
```typescript
import { compile } from "@fleet-sdk/compiler";

// 1. Compile the contract
const ergoTree = compile("sigmaProp(true)", { network: "mainnet" }).toHex();
const contract = chain.newParty({ ergoTree, name: "MyContract" });

// 2. Lock funds into it
new TransactionBuilder(height)
  .from(alice.utxos)
  .to(new OutputBuilder(1_000_000_000n, ergoTree))
  .sendChangeTo(alice.address)
  .payMinFee()
  .build();

// 3. Spend the contract box back out
new TransactionBuilder(height)
  .from(contract.utxos)
  .to(new OutputBuilder(SAFE_MIN_BOX_VALUE, alice.address))
  .sendChangeTo(alice.address)
  .payMinFee()
  .build();
```

---

## Testing Checklist

Before submitting any Fleet SDK code:

- [ ] All ERG amounts use `BigInt` (suffix `n`)
- [ ] All outputs have at least `SAFE_MIN_BOX_VALUE`
- [ ] Token minting captures `tokenId = tx.inputs[0].boxId`
- [ ] Tests use `MockChain`, never a real node
- [ ] `sendChangeTo()` is always set to avoid losing funds
- [ ] `payMinFee()` or `.payFee(RECOMMENDED_MIN_FEE_VALUE)` is called
- [ ] Contract ergoTrees are compiled with `@fleet-sdk/compiler`, never hand-typed
- [ ] Pin all `@fleet-sdk/*` packages to the exact same version in `package.json` —
      mismatched versions (e.g. `mock-chain` bundling a different internal `core`)
      cause confusing type errors on `chain.execute()`

---

## Real Node Integration (Production)

When moving from MockChain to a real node:

```typescript
import { ErgoGraphQLProvider } from "@fleet-sdk/blockchain-providers";

const provider = new ErgoGraphQLProvider("https://gql.ergoplatform.com/");
const utxos    = await provider.getBoxesByAddress(myAddress);
const height   = await provider.getHeight();
```

Replace `alice.addBalance(...)` (MockChain-only helper) with real UTXO fetching.
Replace `chain.execute(...)` with submitting the signed tx to the node.

---

## Resources

- Fleet SDK docs: https://fleet-sdk.github.io/docs/
- Fleet SDK repo: https://github.com/fleet-sdk/fleet
- Ergo Platform docs: https://docs.ergoplatform.com/
- ErgoScript playground: https://wallet.plutomonkey.com/p2s/
- Ergo Explorer (mainnet): https://explorer.ergoplatform.com/
- Ergo Explorer (testnet): https://testnet.ergoplatform.com/

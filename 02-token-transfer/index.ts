/**
 * Tutorial 02: Token Minting and Transfer
 * ========================================
 * Mint a custom token then transfer it to another address.
 */

import { OutputBuilder, TransactionBuilder, SAFE_MIN_BOX_VALUE } from "@fleet-sdk/core";
import { MockChain } from "@fleet-sdk/mock-chain";

const chain = new MockChain({ height: 1_000_000 });
const alice = chain.newParty("Alice");
const bob   = chain.newParty("Bob");

alice.addBalance({ nanoergs: 5_000_000_000n });

console.log("=== Tutorial 02: Token Minting and Transfer ===\n");

// STEP 1: Mint token
const MINT_AMOUNT = 1_000n;

const mintTx = new TransactionBuilder(chain.height)
  .from(alice.utxos)
  .to(
    new OutputBuilder(SAFE_MIN_BOX_VALUE, alice.address.toString())
      .mintToken({ amount: MINT_AMOUNT, name: "DEMO", decimals: 0, description: "Fleet SDK demo token" })
  )
  .sendChangeTo(alice.address.toString())
  .payMinFee()
  .build();

chain.execute(mintTx, { signers: [alice] });

const tokenId = mintTx.inputs[0].boxId;
console.log(`Token minted!`);
console.log(`  Token ID : ${tokenId}`);
console.log(`  Amount   : ${MINT_AMOUNT} DEMO\n`);

// STEP 2: Transfer 200 tokens to Bob
const TRANSFER_AMOUNT = 200n;

const transferTx = new TransactionBuilder(chain.height)
  .from(alice.utxos)
  .to(
    new OutputBuilder(SAFE_MIN_BOX_VALUE, bob.address.toString())
      .addTokens({ tokenId, amount: TRANSFER_AMOUNT })
  )
  .sendChangeTo(alice.address.toString())
  .payMinFee()
  .build();

chain.execute(transferTx, { signers: [alice] });

const bobTokens   = bob.balance.tokens.find(t => t.tokenId === tokenId)?.amount ?? 0n;
const aliceTokens = alice.balance.tokens.find(t => t.tokenId === tokenId)?.amount ?? 0n;

console.log(`Transfer complete!`);
console.log(`  Bob's   DEMO balance : ${bobTokens}`);
console.log(`  Alice's DEMO balance : ${aliceTokens}`);

console.log("\n--- Verification ---");
console.log(`  Bob received ${TRANSFER_AMOUNT} DEMO   : ${bobTokens   === TRANSFER_AMOUNT ? "✓" : "✗"}`);
console.log(`  Alice kept ${MINT_AMOUNT - TRANSFER_AMOUNT} DEMO : ${aliceTokens === MINT_AMOUNT - TRANSFER_AMOUNT ? "✓" : "✗"}`);

console.log("\n✅ Tutorial 02 complete!\n");

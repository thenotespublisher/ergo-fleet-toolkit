/**
 * Tutorial 01: Multi-Recipient Transaction
 * =========================================
 * Send ERG to multiple addresses in a single transaction.
 * Uses @fleet-sdk/mock-chain — no real wallet or node needed.
 */

import { OutputBuilder, TransactionBuilder, SAFE_MIN_BOX_VALUE } from "@fleet-sdk/core";
import { MockChain } from "@fleet-sdk/mock-chain";

const chain = new MockChain({ height: 1_000_000 });

const alice = chain.newParty("Alice");
const bob   = chain.newParty("Bob");
const carol = chain.newParty("Carol");

// Fund Alice using addBalance (real API)
alice.addBalance({ nanoergs: 10_000_000_000n });

console.log("=== Tutorial 01: Multi-Recipient Transaction ===\n");
console.log(`Alice starting balance: ${alice.balance.nanoergs / 1_000_000_000n} ERG`);

const ONE_ERG = 1_000_000_000n;
const TWO_ERG = 2_000_000_000n;

const unsignedTx = new TransactionBuilder(chain.height)
  .from(alice.utxos)
  .to([
    new OutputBuilder(ONE_ERG,  bob.address.toString()),
    new OutputBuilder(TWO_ERG, carol.address.toString()),
  ])
  .sendChangeTo(alice.address.toString())
  .payMinFee()
  .build();

console.log(`\nUnsigned tx built — inputs: ${unsignedTx.inputs.length}, outputs: ${unsignedTx.outputs.length}`);

// execute signs automatically using the keyed parties
const ok = chain.execute(unsignedTx.toEIP12Object(), { signers: [alice] });
console.log(`Executed: ${ok ? "✓" : "✗"}`);

console.log(`\n  Bob's   balance: ${bob.balance.nanoergs   / 1_000_000_000n} ERG`);
console.log(`  Carol's balance: ${carol.balance.nanoergs / 1_000_000_000n} ERG`);
console.log(`  Alice's balance: ${alice.balance.nanoergs / 1_000_000_000n} ERG (after fee)`);

console.log("\n--- Verification ---");
console.log(`  Bob received 1 ERG   : ${bob.balance.nanoergs   === ONE_ERG ? "✓" : "✗"}`);
console.log(`  Carol received 2 ERG : ${carol.balance.nanoergs === TWO_ERG ? "✓" : "✗"}`);
console.log(`  Alice has change     : ${alice.balance.nanoergs  > 0n        ? "✓" : "✗"}`);

console.log("\n✅ Tutorial 01 complete!\n");

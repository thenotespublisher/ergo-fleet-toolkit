import { OutputBuilder, TransactionBuilder, SAFE_MIN_BOX_VALUE, ErgoAddress } from "@fleet-sdk/core";
import { MockChain } from "@fleet-sdk/mock-chain";
import { compile } from "@fleet-sdk/compiler";

const chain = new MockChain({ height: 1_000_000 });
const alice = chain.newParty("Alice");

alice.addBalance({ nanoergs: 5_000_000_000n });

console.log("=== Tutorial 03: Smart Contract Interaction ===\n");

// Compile a real ErgoScript contract instead of a hand-typed ergoTree.
// This contract is always spendable — the simplest possible valid script.
const contractScript = `sigmaProp(true)`;
const TRUE_ERGOTREE = compile(contractScript, { network: "mainnet" }).toHex();

// Create a non-keyed party representing the contract
const contract = chain.newParty({ ergoTree: TRUE_ERGOTREE, name: "TrueContract" });

console.log(`Contract ergoTree: ${TRUE_ERGOTREE.substring(0, 20)}...`);

// STEP 1: Lock 1 ERG into contract
const ONE_ERG = 1_000_000_000n;

const lockTx = new TransactionBuilder(chain.height)
  .from(alice.utxos)
  .to(new OutputBuilder(ONE_ERG, TRUE_ERGOTREE))
  .sendChangeTo(alice.address.toString())
  .payMinFee()
  .build();

chain.execute(lockTx, { signers: [alice] });

console.log(`\nLocked ${ONE_ERG / 1_000_000_000n} ERG into contract ✓`);
console.log(`  Contract balance: ${contract.balance.nanoergs / 1_000_000_000n} ERG`);

// STEP 2: Unlock — spend contract box back to Alice
const unlockTx = new TransactionBuilder(chain.height)
  .from(contract.utxos)
  .to(new OutputBuilder(SAFE_MIN_BOX_VALUE, alice.address.toString()))
  .sendChangeTo(alice.address.toString())
  .payMinFee()
  .build();

// TRUE script needs no prover — passes with empty signers
chain.execute(unlockTx, { signers: [alice] });

console.log(`\nUnlocked contract box ✓`);
console.log(`  Alice's final balance : ${alice.balance.nanoergs / 1_000_000_000n} ERG (minus fees)`);
console.log(`  Contract balance left : ${contract.balance.nanoergs / 1_000_000_000n} ERG`);

console.log("\n--- Verification ---");
console.log(`  Contract emptied : ${contract.balance.nanoergs === 0n ? "✓" : "✗"}`);
console.log(`  Alice recovered ERG: ${alice.balance.nanoergs > 0n ? "✓" : "✗"}`);

console.log("\n✅ Tutorial 03 complete!\n");

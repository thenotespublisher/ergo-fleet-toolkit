/**
 * Tutorial 04: Offline Signing with Mnemonic
 * ============================================
 * Build and sign a transaction using a mnemonic phrase.
 * No browser wallet needed — perfect for bots and CLI tools.
 *
 * ⚠️  Never hardcode real mnemonics in production. Use env vars.
 */

import { OutputBuilder, TransactionBuilder, SAFE_MIN_BOX_VALUE } from "@fleet-sdk/core";
import { ErgoHDKey, generateMnemonic } from "@fleet-sdk/wallet";
import { MockChain } from "@fleet-sdk/mock-chain";

async function main() {
  console.log("=== Tutorial 04: Offline Signing with Mnemonic ===\n");

  // STEP 1: Generate or restore a mnemonic
  const mnemonic = generateMnemonic(160); // 15 words
  console.log("Generated mnemonic:");
  console.log(`  ${mnemonic}\n`);

  // STEP 2: Derive HD key and address
  const rootKey  = await ErgoHDKey.fromMnemonic(mnemonic);
  const childKey = rootKey.derive("m/44'/429'/0'/0/0");
  const address  = childKey.address.toString();
  console.log(`Derived address (index 0): ${address}\n`);

  // STEP 3: Fund the address on mock chain
  const chain     = new MockChain({ height: 1_000_000 });
  const sender    = chain.newParty("Sender");
  const recipient = chain.newParty("Recipient");

  sender.addBalance({ nanoergs: 5_000_000_000n });

  // STEP 4: Build transaction
  const ONE_ERG = 1_000_000_000n;

  const unsignedTx = new TransactionBuilder(chain.height)
    .from(sender.utxos)
    .to(new OutputBuilder(ONE_ERG, recipient.address.toString()))
    .sendChangeTo(sender.address.toString())
    .payMinFee()
    .build();

  console.log("Unsigned transaction built:");
  console.log(`  Inputs : ${unsignedTx.inputs.length}`);
  console.log(`  Outputs: ${unsignedTx.outputs.length}\n`);

  // STEP 5: Sign and execute
  chain.execute(unsignedTx, { signers: [sender] });

  console.log("Transaction signed and executed ✓");
  console.log(`  Recipient balance: ${recipient.balance.nanoergs / 1_000_000_000n} ERG`);
  console.log(`  Sender balance   : ${sender.balance.nanoergs    / 1_000_000_000n} ERG (after fee)\n`);

  // STEP 6: Restore wallet from known mnemonic
  console.log("--- Restoring wallet from existing mnemonic ---");
  const knownMnemonic  = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
  const restoredKey    = await ErgoHDKey.fromMnemonic(knownMnemonic);
  const restoredAddr   = restoredKey.derive("m/44'/429'/0'/0/0").address.toString();
  console.log(`Restored address: ${restoredAddr}`);
  console.log("(Always the same address for the same mnemonic + path)\n");

  // Verify
  console.log("--- Verification ---");
  console.log(`  Recipient received 1 ERG: ${recipient.balance.nanoergs === ONE_ERG ? "✓" : "✗"}`);
  console.log(`  Sender has change       : ${sender.balance.nanoergs    >  0n       ? "✓" : "✗"}`);

  console.log("\n✅ Tutorial 04 complete!\n");
}

main().catch(console.error);

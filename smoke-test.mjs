#!/usr/bin/env node
// x402 payment smoke test for CI. Exits non-zero if any step of the payment
// flow fails, so a broken agent-payment stack fails the build.

import { appendFileSync } from "node:fs";
import { wrapFetchWithPayment } from "@x402/fetch";
import { x402Client } from "@x402/core/client";
import { registerExactEvmScheme } from "@x402/evm/exact/client";
import { privateKeyToAccount } from "viem/accounts";

const endpoint = process.env.X402_ENDPOINT || "https://test.sycamore-api.com/api/verify";
const dryRun = String(process.env.X402_DRY_RUN).toLowerCase() === "true";
const pk = process.env.X402_PRIVATE_KEY;
const email = process.env.X402_RECEIPT_EMAIL;

function out(k, v) {
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${k}=${v}\n`);
}
function fail(msg) {
  console.error(`::error::x402 smoke test failed: ${msg}`);
  process.exit(1);
}

const bare = await fetch(endpoint).catch((e) => fail(`endpoint unreachable: ${e.message}`));
if (bare.status !== 402) fail(`expected HTTP 402, got ${bare.status}`);
console.log("✓ 402 challenge received");

if (dryRun) {
  console.log("Dry run: challenge OK, no payment made.");
  process.exit(0);
}
if (!pk) fail("private-key input is required for a paid run");

const account = privateKeyToAccount(pk);
const client = new x402Client();
registerExactEvmScheme(client, { signer: account });
const paidFetch = wrapFetchWithPayment(fetch, client);

const url = email ? `${endpoint}?receipt_email=${encodeURIComponent(email)}` : endpoint;
const res = await paidFetch(url).catch((e) => fail(`payment failed: ${e.message}`));
if (res.status !== 200) fail(`paid request returned ${res.status}`);

const settlementHeader =
  res.headers.get("x-payment-response") || res.headers.get("payment-response");
if (!settlementHeader) fail("no settlement header — payment did not settle on-chain");
const settlement = JSON.parse(Buffer.from(settlementHeader, "base64").toString("utf8"));
if (!settlement.success) fail(`settlement unsuccessful: ${JSON.stringify(settlement)}`);

const report = await res.json();
const bad = (report.steps || []).filter(
  (s) => s.status !== "pass" && s.status !== "in_band_header",
);
if (bad.length) fail(`report steps failed: ${JSON.stringify(bad)}`);

console.log(`✓ payment settled — tx ${settlement.transaction}`);
console.log(`✓ all report steps passed — receipt ${report.receipt_id}`);
console.log(`✓ payer ${account.address}`);
out("receipt-id", report.receipt_id);
out("tx-hash", settlement.transaction);
console.log("\nYour agent is wired correctly.");

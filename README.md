# x402 Payment Smoke Test (GitHub Action)

**Fail your build if your AI agent can't pay.** A CI smoke test for agentic payments:
on every deploy, this action makes a real [x402](https://docs.x402.org) payment and
fails the workflow if any step of the flow breaks — 402 handling, payment
authorization, on-chain settlement, or the diagnostic report.

Powered by the [Sycamore Agent Payment Test](https://test.sycamore-api.com) endpoint.

## Usage

```yaml
name: payment-smoke-test
on: [push, workflow_dispatch]

jobs:
  x402:
    runs-on: ubuntu-latest
    steps:
      - uses: sansscott/x402-payment-smoke-test@v1
        with:
          private-key: ${{ secrets.X402_WALLET_KEY }}   # funded wallet (USDC on Base)
```

### Free dry run (no payment)

Verify your client parses 402 challenges without spending anything:

```yaml
      - uses: sansscott/x402-payment-smoke-test@v1
        with:
          dry-run: "true"
```

### Test your own endpoint

```yaml
      - uses: sansscott/x402-payment-smoke-test@v1
        with:
          private-key: ${{ secrets.X402_WALLET_KEY }}
          endpoint: "https://your-api.example.com/paid-route"
```

## Inputs

| Input | Required | Default | Description |
|---|---|---|---|
| `private-key` | for paid runs | — | Hex private key of a funded EVM wallet (USDC on Base). Use a repo secret. |
| `endpoint` | no | Sycamore test endpoint | x402 endpoint to test |
| `dry-run` | no | `false` | Only fetch the free 402 challenge |
| `receipt-email` | no | — | Email for a signed receipt |

## Outputs

| Output | Description |
|---|---|
| `receipt-id` | Receipt ID of the verified payment |
| `tx-hash` | On-chain settlement transaction hash |

## Cost

Each paid run costs whatever the target endpoint charges (the Sycamore test endpoint
is $10 USDC on Base). Use `dry-run: "true"` on frequent triggers and paid runs on
release/deploy to control spend.

## License

MIT

# 07 — Dashboard specification

## Navigation

1. Overview
2. Market Watch
3. Opportunities
4. Earnings Ledger
5. Portfolio
6. Alerts
7. Integrations
8. System Health

## Overview

Show confirmed portfolio value and valuation time; verified crypto earned; pending payouts; asset quantities; watchlist and price freshness; verified opportunities; open alerts; and scheduled job status.

If no wallet or exchange balance is connected, show Not connected or No verified balance data. Never substitute market value for account balance.

## Market Watch

Initial watchlist: BTC, ETH, SOL, XRP, USDC. Show latest price, quote currency, provider, observation time, 24h change when supplied, and stale status. Do not issue buy/sell instructions.

## Opportunities

Filter by eligibility, review state, payout asset, source, required time, no-deposit flag, and risk. Detail view includes source terms, evidence, eligibility, fees, payout threshold, and review history.

## Earnings ledger

Show event date, event type, asset, quantity, USD value at event time if available, source, receipt/transaction reference, verification status, fee, and notes. Transfers never count as income. Earned rewards and purchased assets remain separate.

## Portfolio

Separate confirmed wallet balances, connected exchange balances, manual balances, estimated valuations, allocation, source, and freshness. Do not pre-fill allocation targets as investment advice.

## Integrations

Display exact connection state and permissions. Binance public market data is read-only. Wallet monitoring and earning providers remain Not connected until configured and verified.

## Mobile requirements

Responsive single-column layout, high-contrast freshness/status indicators, compact asset cards, readable ledger, and clear approval details.

# Financial account connections

## Decision

Keep the retirement planner standalone. Use **Accounts** to reconcile opening balances and **Plan history** to record dated totals. Keep manual editing available even if a source is unavailable. No institution connection, credentials, subscription, AI service or background refresh is part of this release.

| Approach | What it can do | Tradeoffs | Decision |
| --- | --- | --- | --- |
| Manual balances and snapshots | Works locally for any institution or private asset | The user must update balances and confirm dates | Available now |
| User-selected statement file | Could prefill a reconciliation review locally | Institutions use different headers, dates, signs and account types. Files can include identifying information | Feasible future option, starting with a documented CSV template |
| Live aggregation | Could refresh supported holdings and liabilities | Requires a remote service, consent, credential protection, monitoring, vendor terms and support | Outside the standalone product |

The existing plan import accepts planner backups. It does not read bank statements.

## What a local import would need

1. Read a file only after the user chooses it. Parse in memory and reject malformed, ambiguous or oversized data. Ignore account numbers, credentials and transaction descriptions. Display the statement date, currency and balance sign.
2. Ask the user to confirm owner, tax treatment and mapping to one existing account or a new account. Keep pre-tax and Roth amounts separate. Never infer tax basis, contribution history, ownership or loan terms from a balance.
3. Match by a local account identifier and date. Warn on duplicates, stale balances, missing accounts and conflicting totals. Never add a holding to an account total that already includes it. Avoid counting a mortgage as a separate installment loan.
4. Show a before-and-after comparison. Require confirmation before replacing an opening balance. Offer a snapshot first. Recording an actual total alone must leave the projection unchanged.
5. Test repeated import, cancellation, joint ownership, inconsistent signs, invalid dates, partial statements, unsupported currencies, duplicate accounts and storage failures. Verify no network requests and unchanged results for plans without imports.

## Why a live connection needs separate infrastructure

For example, [Plaid Link](https://plaid.com/docs/link/) handles the user connection. The [Items API](https://plaid.com/docs/api/items/) exchanges a temporary token for ongoing access and supports removing the connection. A trusted backend would need to control this exchange and protect provider secrets. A static browser bundle cannot keep a shared provider secret private. [Investments](https://plaid.com/docs/investments/) and [Liabilities](https://plaid.com/docs/liabilities/add-to-app/) use different data flows. A future pilot would have to verify institution and product coverage for actual retirement plans and loans.

Before reconsidering live access, obtain a separate product decision and operating budget. Verify vendor pricing, legal and security obligations, institution support, refresh frequency and outage handling. Scope access to read-only data. Require explicit consent, authentication, secure server-side token storage, redacted logs, revocation, deletion and a tested incident response process. Show the last successful refresh and allow users to reject a change. Never substitute a zero balance for a failed refresh.

A pilot should proceed only if it handles consent withdrawal, failed refreshes and repeated synchronization without changing a saved scenario unexpectedly. It would be a separate connected service with ongoing costs.

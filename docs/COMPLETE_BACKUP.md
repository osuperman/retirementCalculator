# Keeping a complete copy of your planner

## Make a backup

1. Save your current plan and any edits you want to keep. Choose **Back up or restore everything** from **More**.
2. Choose **Make a backup**. If you share a computer or a drive, consider protecting the file with a password. Keep the password separately. The planner cannot reset it.
3. Choose **Download complete backup**. Check your Downloads folder for a dated JSON file. Copy it to a safe place outside this browser, ideally on a different device.
4. Select **I have my backup** after you find the file. You can turn on a reminder every 30 days. It appears inside the planner when you use it. There are no emails, notifications or automatic uploads.

The backup contains saved and archived plans, names, notes, assumptions, base-plan status, setup progress, readiness checks, annual checklists and private notes, recorded balances, snapshots and their calculations, report sections and reading preferences. It includes single and couple histories for each plan.

Temporary changes and unsaved plans or journals must be saved first. The backup does not include chat messages, credentials, unrelated browser data or the separate recovery copy of the previous save. Anyone with an unprotected file can read its contents. A protected file still leaves the planner’s existing browser storage unchanged.

## Try a restore

Open **Back up or restore everything** from the starting screen or **More** and choose **Restore from a file**. Choose the downloaded file and enter its password if needed. You can inspect the date, names and record counts without changing anything. Close the window to stop here.

To finish restoring, save any open work, close other planner tabs, choose whether to apply the saved preferences and confirm the reload. Restored plans appear in **Scenario center**. Archived plans remain archived. Each plan has a new ID and an independent history. Existing plans stay in place. Matching names get a “restored” suffix. An existing base plan stays protected.

If a file is damaged, the planner checks its structure before adding any plan. If a password fails, check the password or try another copy. If this browser is full or its current plans cannot be read, use a fresh browser profile to open the backup without touching the original data.

## Which option should I choose?

| Goal | Option |
| --- | --- |
| Move saved plans and their private history to another device | Back up or restore everything |
| Transfer inputs for one plan | Export this plan and Import a plan |
| Recover the previous copy of saved plans in this browser | Use the previous-save recovery option in More when available |
| Share just the sections you want to discuss | Customize report |

## Implementation notes

The file format is versioned. Version 1 accepts up to 32 MB. Save and restore run locally. Password protection requires the browser’s Web Crypto API, typically available on localhost and secure origins. The planner uses a fresh random salt, PBKDF2 with SHA-256 and 600,000 iterations, and an AES-256-GCM key with a fresh 96-bit initialization vector. See the [Web Crypto key derivation guide](https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveKey), [AES-GCM parameters](https://developer.mozilla.org/en-US/docs/Web/API/AesGcmParams) and [OWASP guidance on PBKDF2](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html#pbkdf2).

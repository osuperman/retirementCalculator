import { Fragment } from 'react';
import { fmtMoney } from '../finance/engine.js';
import { conversionSource } from './accountPalette.js';
import { fieldMoneyRole } from './moneyRoles.js';

export function CoupleOwnerDetailGrid({ ownerDetails, iraConversion, activeOnly = false }) {
  if (!ownerDetails) return null;
  const primary = ownerDetails.primary || {};
  const spouse = ownerDetails.spouse || {};
  const primaryName = primary.name || "Primary";
  const spouseName = spouse.name || "Spouse";
  const primaryPlan = primary.employerPlanLabel || "401(k)";
  const spousePlan = spouse.employerPlanLabel || "403(b)";
  const rows = [
    ...(primary.wages || spouse.wages ? [["Salary", "wages"]] : []),
    ["Pension", "pension"],
    ["Social Security", "ss"],
    ["Part-time", "partTime"],
    [`${primaryPlan} / ${spousePlan} withdrawal`, "from401k"],
    ["Traditional IRA withdrawal", "fromIra"],
    ["Roth account withdrawal", "fromRoth"],
    ["HSA withdrawal", "hsaWithdrawal"],
    ["Required withdrawal (RMD)", "rmdAmount"],
    ["Roth conversion", "conversion"],
  ];
  const activeRows = rows.filter(([, field]) => primary[field] > 0 || spouse[field] > 0);
  if (!activeRows.length) return null;

  return (
    <div className="grid grid-cols-[1.2fr_1fr_1fr] gap-x-3 gap-y-1 rounded-md border border-line-soft bg-surface p-3 text-[12px]">
      <div className="font-semibold text-ink-muted">By person</div>
      <div className="text-right font-semibold text-ink-secondary">{primaryName}</div>
      <div className="text-right font-semibold text-ink-secondary">{spouseName}</div>
      {(activeOnly ? activeRows : rows).map(([label, field]) => (
        <Fragment key={label}>
          <div className="text-ink-muted">{label}</div>
          <div className="text-right font-mono text-primary" data-money={fieldMoneyRole(field,primary[field])}>
            {primary[field] > 0 ? fmtMoney(primary[field]) : "-"}
          </div>
          <div className="text-right font-mono text-primary" data-money={fieldMoneyRole(field,spouse[field])}>
            {spouse[field] > 0 ? fmtMoney(spouse[field]) : "-"}
          </div>
        </Fragment>
      ))}
      {(primary.conversion || spouse.conversion) > 0 && (
        <div className="col-span-3 mt-1 text-ink-tertiary">
          {primary.conversion > 0 && <>{primaryName} · {conversionSource(primary.conversion, iraConversion?.primary, primaryPlan)} → Roth IRA{' '}
            <span data-money={fieldMoneyRole('conversion',primary.conversion)}>{fmtMoney(primary.conversion)}</span></>}
          {primary.conversion > 0 && spouse.conversion > 0 ? " | " : ""}
          {spouse.conversion > 0 && <>{spouseName} · {conversionSource(spouse.conversion, iraConversion?.spouse, spousePlan)} → Roth IRA{' '}
            <span data-money={fieldMoneyRole('conversion',spouse.conversion)}>{fmtMoney(spouse.conversion)}</span></>}
        </div>
      )}
    </div>
  );
}

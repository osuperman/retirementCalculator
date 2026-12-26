import { Fragment } from 'react';
import { fmtMoney } from '../finance/engine.js';
import { conversionSource } from './accountPalette.js';

export function CoupleOwnerDetailGrid({ ownerDetails, iraConversion, activeOnly = false }) {
  if (!ownerDetails) return null;
  const primary = ownerDetails.primary || {};
  const spouse = ownerDetails.spouse || {};
  const primaryName = primary.name || "Primary";
  const spouseName = spouse.name || "Spouse";
  const primaryPlan = primary.employerPlanLabel || "401k";
  const spousePlan = spouse.employerPlanLabel || "403b";
  const rows = [
    ...(primary.wages || spouse.wages ? [["Salary", primary.wages, spouse.wages]] : []),
    ["Pension", primary.pension, spouse.pension],
    ["Social Security", primary.ss, spouse.ss],
    ["Part-time", primary.partTime, spouse.partTime],
    [`${primaryPlan} / ${spousePlan} withdrawal`, primary.from401k, spouse.from401k],
    ["IRA withdrawal", primary.fromIra, spouse.fromIra],
    ["Roth withdrawal", primary.fromRoth, spouse.fromRoth],
    ["HSA use", primary.hsaWithdrawal, spouse.hsaWithdrawal],
    ["RMD", primary.rmdAmount, spouse.rmdAmount],
    ["Roth transfer", primary.conversion, spouse.conversion],
  ];
  const activeRows = rows.filter(([, primaryValue, spouseValue]) =>
    (primaryValue || 0) > 0 || (spouseValue || 0) > 0,
  );
  if (!activeRows.length) return null;

  return (
    <div className="grid grid-cols-[1.2fr_1fr_1fr] gap-x-3 gap-y-1 rounded border border-slate-200 bg-white p-3 text-[12px]">
      <div className="font-semibold text-slate-500">By person</div>
      <div className="text-right font-semibold text-slate-700">{primaryName}</div>
      <div className="text-right font-semibold text-slate-700">{spouseName}</div>
      {(activeOnly ? activeRows : rows).map(([label, primaryValue, spouseValue]) => (
        <Fragment key={label}>
          <div className="text-slate-500">{label}</div>
          <div className="text-right font-mono text-slate-800">
            {primaryValue > 0 ? fmtMoney(primaryValue) : "-"}
          </div>
          <div className="text-right font-mono text-slate-800">
            {spouseValue > 0 ? fmtMoney(spouseValue) : "-"}
          </div>
        </Fragment>
      ))}
      {(primary.conversion || spouse.conversion) > 0 && (
        <div className="col-span-3 mt-1 text-slate-600">
          {primary.conversion > 0
            ? `${primaryName} · ${conversionSource(primary.conversion, iraConversion?.primary, primaryPlan)} → Roth ${fmtMoney(primary.conversion)}`
            : ""}
          {primary.conversion > 0 && spouse.conversion > 0 ? " | " : ""}
          {spouse.conversion > 0
            ? `${spouseName} · ${conversionSource(spouse.conversion, iraConversion?.spouse, spousePlan)} → Roth ${fmtMoney(spouse.conversion)}`
            : ""}
        </div>
      )}
    </div>
  );
}

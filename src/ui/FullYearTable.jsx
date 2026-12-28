import { useState } from 'react';
import { fmtMoney, fmtMoneyFull, isShortfallYear } from '../finance/engine.js';
import { ageLabel, yearLabel } from './yearLabels.js';
import { accountColor, accountLabel, conversionSource, INCOME_SERIES, withdrawalLabel } from './accountPalette.js';
import { CompositionLegend, YearComposition } from './YearComposition.jsx';
import { CoupleOwnerDetailGrid } from './CoupleOwnerDetailGrid.jsx';
import { SaleAmount } from './HomeSale.jsx';
import { fieldMoneyRole } from './moneyRoles.js';
import './FullYearTable.css';

const phases = { bridge: 'Bridge', mid: 'Flex', medicare: 'Medicare', ss: 'Social Security' };
const accounts = [
  ['fromCash', 'cash'], ['fromTaxable', 'taxable'], ['fromInherited', 'inherited'],
  ['from401k', 'k401'], ['fromIra', 'tradIra'], ['fromRoth', 'roth'], ['hsaWithdrawal', 'hsa'],
];

function Amount({ row, field }) {
  const value = row[field];
  return <span className="projection-money" data-money={fieldMoneyRole(field,value)} title={fmtMoneyFull(value)}>{fmtMoney(value)}</span>;
}

function Transfer({ row, raw }) {
  if (!row.conversion) return '—';
  const ira = raw.ownerDetails
    ? (raw.iraConversion?.primary || 0) + (raw.iraConversion?.spouse || 0)
    : raw.iraConversion;
  const source = conversionSource(raw.conversion, ira, raw.ownerDetails ? 'employer plans' : '401k');
  return <span><Amount row={row} field="conversion"/><small>From {source}</small></span>;
}

function Sources({ row, sources, label, separate, kind }) {
  if (separate) return sources.map(({key}) =>
    <td key={key} className={kind} data-source={key}>
      {row[key] ? <Amount row={row} field={key}/> : '—'}
    </td>
  );
  const active = sources.filter(({key}) => row[key]);
  return <td className={kind} data-label={label}>
    {active.length ? <dl>{active.map(({key, label, account}) =>
      <div key={key} data-source={key}>
        <dt>{account && <i aria-hidden="true" style={{background:accountColor(account)}}/>}{label}</dt>
        <dd><Amount row={row} field={key}/></dd>
      </div>
    )}</dl> : '—'}
  </td>;
}

function YearEvents({ row, shortfall, span }) {
  const items = [
    shortfall && <strong className="projection-gap">Shortfall · <span data-money={fieldMoneyRole('unmetCashFlow',row.unmetCashFlow)}>{fmtMoneyFull(row.unmetCashFlow)}</span> still needed</strong>,
    row.inheritanceDeposit && <span className="cash-deposit">Inheritance · {row.inheritanceDeposit.detail}</span>,
    row.homeSale && <SaleAmount sale={row.homeSale}/>,
    row.rmdAmount > 0 && <span>Required withdrawal (RMD) <Amount row={row} field="rmdAmount"/></span>,
    row.inheritedRmdAmount > 0 && <span>Required from inherited accounts <Amount row={row} field="inheritedRmdAmount"/></span>,
    row.surplusToCash > 500 && <span>Surplus saved to cash <Amount row={row} field="surplusToCash"/></span>,
    row.irmaaTriggered && <span className="projection-cost">Medicare surcharge (IRMAA) <Amount row={row} field="irmaaSurcharge"/></span>,
    row.acaSubsidy > 0 && <span>Marketplace assistance <Amount row={row} field="acaSubsidy"/></span>,
    row.reserveUsed > 0 && <span className="projection-cost">Cash reserve used <Amount row={row} field="reserveUsed"/> (reserve target {fmtMoney(row.cashFloor)})</span>,
    row.earlyPenalty > 0 && <span className="projection-cost">Early withdrawal penalty <Amount row={row} field="earlyPenalty"/></span>,
  ].filter(Boolean);
  if (!items.length) return null;
  return <tr className="projection-events"><td colSpan={span}>
    <ul aria-label={`Highlights for ${yearLabel(row.year,row)}`}>
      {items.map((item,index) => <li key={index}>{item}</li>)}
    </ul>
  </td></tr>;
}

export function FullYearTable({ visible, rows, adjustRow, summary, selectedYear, onSelect, real, maximum,
  couple, hasPension, hasInherited }) {
  const [separate, setSeparate] = useState(false);
  const [byPerson, setByPerson] = useState(false);
  const income = INCOME_SERIES.filter(({key}) => {
    if (key === 'pension') return hasPension || rows.some(row => row.pension);
    return key !== 'wages' || rows.some(row => row.wages);
  });
  const withdrawals = accounts
    .filter(([key]) => key !== 'fromInherited' || hasInherited || rows.some(row => row.fromInherited))
    .map(([key, account]) => ({
      key, account, label: account === 'cash' ? accountLabel(account) : withdrawalLabel(account,couple),
    }));
  const showTransfer = separate || rows.some(row => row.conversion > 0);
  const span = 5 + Number(showTransfer) + (separate ? income.length + withdrawals.length : 2);
  const depth = separate ? 2 : 1;
  return <div className={visible ? 'full-year-view' : 'full-year-view full-year-hidden'}>
    <div className="projection-options print:hidden">
      <label><input type="checkbox" checked={separate} onChange={event => setSeparate(event.target.checked)}/>
        Show each source in its own column</label>
      {couple && <label><input type="checkbox" checked={byPerson} onChange={event => setByPerson(event.target.checked)}/>
        Show figures by person</label>}
    </div>
    <CompositionLegend rows={rows} couple={couple}/>
    <div className="year-table-scroll" role="region" aria-label="Year-by-year projection table" tabIndex={separate ? 0 : undefined}>
      <table className={separate ? 'projection separate-sources' : 'projection grouped-sources'}
        aria-label={`Projected retirement years in ${real ? 'today’s' : 'future'} dollars`}>
        {separate && <>
          <colgroup span={4}/>
          <colgroup span={income.length}/>
          <colgroup span={withdrawals.length}/>
          <colgroup span={2}/>
        </>}
        <thead>
          <tr>
            <th scope="col" rowSpan={depth} className="year-identity">Year</th>
            <th scope="col" rowSpan={depth} className="projection-phase">Phase</th>
            <th scope="col" rowSpan={depth}>Spending</th>
            <th scope="col" rowSpan={depth}>Tax</th>
            <th scope={separate ? 'colgroup' : 'col'} className="projection-income" colSpan={separate ? income.length : 1}>Income</th>
            <th scope={separate ? 'colgroup' : 'col'} className="projection-draws" colSpan={separate ? withdrawals.length : 1}>Account withdrawals</th>
            {showTransfer && <th scope="col" rowSpan={depth} className="projection-transfer">Roth conversion</th>}
            <th scope="col" rowSpan={depth} className="projection-value">Year-end portfolio value</th>
          </tr>
          {separate && <tr>
            {income.map(({key,label}) => <th key={key} scope="col" className="projection-income">{label}</th>)}
            {withdrawals.map(({key,label}) => <th key={key} scope="col" className="projection-draws">{label}</th>)}
          </tr>}
        </thead>
        {rows.map(raw => {
          const row = adjustRow(raw);
          const selected = selectedYear === row.year;
          // The shortfall threshold applies to the original projection, before display adjustments.
          const shortfall = isShortfallYear(raw, summary);
          return <tbody key={row.year} data-selected={selected} data-shortfall={shortfall} data-milestone={Math.round(row.age) % 5 === 0}>
            <tr data-year-row="true" aria-current={selected ? 'true' : undefined}>
              <th className="year-identity" scope="rowgroup">
                <button type="button" aria-label={`Inspect year ${yearLabel(row.year,row)}`} onClick={() => onSelect(row.year)}>
                  <span>{row.year}</span><small>{ageLabel(row.year,row)}</small>
                </button>
              </th>
              <td className="projection-phase"><span data-phase={row.phase}>{phases[row.phase] ?? row.phase}</span></td>
              <td data-label="Spending"><Amount row={row} field="spending"/></td>
              <td data-label="Tax">{row.tax ? <Amount row={row} field="tax"/> : '—'}</td>
              <Sources label="Income" kind="projection-income" sources={income} row={row} separate={separate}/>
              <Sources label="Account withdrawals" kind="projection-draws" sources={withdrawals} row={row} separate={separate}/>
              {showTransfer && <td data-label="Roth conversion" className="projection-transfer">
                <Transfer row={row} raw={raw}/>
              </td>}
              <td className="projection-value" data-label="Year-end portfolio value">
                <Amount row={row} field="total"/>
                <YearComposition row={row} maximum={maximum} real={real} couple={couple}/>
              </td>
            </tr>
            <YearEvents row={row} shortfall={shortfall} span={span}/>
            {couple && row.ownerDetails && <tr className={byPerson ? 'projection-owners' : 'projection-owners print-only-owners'}>
              <td colSpan={span}><CoupleOwnerDetailGrid ownerDetails={row.ownerDetails} iraConversion={row.iraConversion} activeOnly={!separate}/></td>
            </tr>}
          </tbody>;
        })}
      </table>
    </div>
  </div>;
}

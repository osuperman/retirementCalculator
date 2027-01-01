import { SaleAmount } from './HomeSale.jsx';
import { ageLabel, plainDetail, yearLabel } from './yearLabels.js';
import { fmtMoneyFull, isShortfallYear } from '../finance/engine.js';
import { moneyRole } from './moneyRoles.js';

export function CompactYearTable({ rows, adjustRow, summary, selectedYear, onSelect }) {
  return <div className="compact-year-view">
    <p>Select a year for its complete breakdown. Account withdrawals exclude Roth conversions.</p>
    <table className="compact-year-table">
      <thead><tr>{[rows[0]?.spouseAge != null ? 'Year / ages' : 'Year / age', 'Income', 'Account withdrawals', 'Spending + tax', 'Year-end portfolio value'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      {rows.map(raw => {
        const row = adjustRow(raw);
        const income = (row.wages || 0) + (row.partTime || 0) + (row.ss || 0) + (row.pension || 0);
        const withdrawals = ['fromCash', 'fromTaxable', 'from401k', 'fromIra', 'fromRoth', 'fromInherited', 'hsaWithdrawal'].reduce((sum, key) => sum + (row[key] || 0), 0);
        const shortfall = isShortfallYear(raw, summary);
        return <tbody key={row.year}>
          <tr data-shortfall={shortfall} data-selected={selectedYear === row.year}>
            <th scope="rowgroup"><button aria-label={`See details for ${yearLabel(row.year,row)}`} onClick={() => onSelect(row.year)}>{row.year}<small>{ageLabel(row.year,row)}</small></button>
              {shortfall && <span className="compact-year-warning">Shortfall</span>}</th>
            {[
              ['Income', income, 'in'],
              ['Account withdrawals', withdrawals, 'transfer'],
              ['Spending + tax', (row.spending || 0) + (row.tax || 0), 'out'],
              ['Year-end portfolio value', row.total],
            ].map(([label,value,role]) => <td key={label} data-label={label}>
              <span data-money={moneyRole(value,role)}>{fmtMoneyFull(value)}</span>
            </td>)}
          </tr>
          {(row.homeSale || row.inheritanceDeposit) && <tr className="compact-year-events"><td colSpan={5}>
            {row.homeSale && <SaleAmount sale={row.homeSale}/>}
            {row.inheritanceDeposit && <span className="cash-deposit">Inheritance: {plainDetail(row.inheritanceDeposit.detail)}</span>}
          </td></tr>}
        </tbody>;
      })}
    </table>
  </div>;
}

import { SaleAmount } from './HomeSale.jsx';
import { yearLabel } from './yearLabels.js';
import { fmtMoneyFull, isShortfallYear } from '../finance/engine.js';

export function CompactYearTable({ rows, adjustRow, summary, selectedYear, onSelect }) {
  return <div className="compact-year-view">
    <p>Select a year for its complete breakdown. Withdrawals exclude Roth conversions; income shows spendable pay, Social Security and pension.</p>
    <table className="compact-year-table">
      <thead><tr>{['Year / Age', 'Income', 'Withdrawals', 'Spending + tax', 'Year-end portfolio value'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{rows.filter(row => row.phase !== 'accumulation').map(raw => {
        const row = adjustRow(raw);
        const income = (row.wages || 0) + (row.partTime || 0) + (row.ss || 0) + (row.pension || 0);
        const withdrawals = ['fromCash', 'fromTaxable', 'from401k', 'fromIra', 'fromRoth', 'fromInherited', 'hsaWithdrawal'].reduce((sum, key) => sum + (row[key] || 0), 0);
        const shortfall = isShortfallYear(raw, summary);
        return <tr key={row.year} data-shortfall={shortfall} data-selected={selectedYear === row.year}>
          <th scope="row"><button aria-label={`See details for ${yearLabel(row.year,row)}`} onClick={() => onSelect(row.year)}>{row.year}<small>Age {Math.round(row.primaryAge ?? row.age)}{row.spouseAge != null ? ` / ${Math.round(row.spouseAge)}` : ''}</small></button>
            {row.homeSale && <SaleAmount sale={row.homeSale}/>}
            {row.inheritanceDeposit && <span className="cash-deposit">Inheritance · {row.inheritanceDeposit.detail}</span>}
            {shortfall && <span className="compact-year-warning">SHORTFALL</span>}</th>
          {[['Income', income], ['Withdrawals', withdrawals], ['Spending + tax', (row.spending || 0) + (row.tax || 0)], ['Year-end portfolio value', row.total]].map(([label, value]) => <td key={label} data-label={label}>{fmtMoneyFull(value)}</td>)}
        </tr>;
      })}</tbody>
    </table>
  </div>;
}

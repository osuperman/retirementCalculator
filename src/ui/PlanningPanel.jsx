import { useEffect, useState } from 'react'
import { getDisplayInputs, isCoupleMode, PROJECTION_START_YEAR } from '../finance/engine.js'
import { studies } from './planning.js'
import './PlanningPanel.css'

const descriptions = {
  retirement: 'Fewest combined working years first, testing each future age through 75 or the planning horizon. Pension dates stay fixed.',
  social: 'Highest ending balance first. Tests ages 62–70 with the selected claim month. Past claiming ages stay fixed.',
  roth: 'Highest estimated after-tax wealth first. Tests 11 annual employer plan and traditional IRA conversion targets per person from zero to the cap, from retirement until claiming. The exit rate applies to remaining pretax balances only.',
  cash: 'Highest ending balance first. Reserve strategies use your existing cash floor.',
  spending: 'Essentials scales household and survivor lifestyle spending together. Flexible spending uses the selected portfolio trigger and lifestyle cut. Loss scenarios start retirement with a 30% investment loss.',
  pension: 'Compare your entered pension with replacing it entirely by a pretax traditional IRA rollover today.',
  harvest: 'Enter eligible long-term losses after wash-sale adjustments. Both cases use your opening carryforward. Only the harvest case adds the new loss.',
  survivor: 'Assumes death in December and a spousal rollover. Uses your survivor benefit settings and the selected share of household base expenses.',
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

function LossSchedule({ rows }) {
  const savings = rows.reduce((sum, row) => sum + row.savings, 0)
  return <>
    <p><b>{money.format(savings)} estimated federal tax reduction</b> across the projection, with {money.format(rows.at(-1).remaining)} of losses left.</p>
    <p>Losses offset realized gains first, then up to $3,000 of taxable ordinary income per year. This estimate holds projected income, sales and Social Security taxation fixed. It excludes replacement investment basis changes, future recapture, state taxes and benefit effects. Check purchases within 30 days before and after the sale for wash sales. <a href="https://www.irs.gov/taxtopics/tc409">IRS loss rules</a> · <a href="https://www.irs.gov/publications/p550">Wash sales</a></p>
    <div className="planning-scroll">
      <table>
        <thead><tr>{['Year', 'Gains', 'Offset', 'Income deduction', 'Loss carried', 'Without harvest', 'With harvest', 'Tax saved'].map(title => <th key={title}>{title}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.year}>
          <th scope="row">{row.year}</th>
          {['gains', 'offset', 'deduction', 'remaining', 'beforeTax', 'tax', 'savings'].map(key => <td key={key}>{money.format(row[key])}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </>
}

export default function PlanningPanel({ inputs }) {
  const couple = isCoupleMode(inputs)
  const display = getDisplayInputs(inputs)
  const start = display.projectionStartYear ?? PROJECTION_START_YEAR
  const end = start + display.planThroughAge - display.currentAge
  const [selection, setSelection] = useState('retirement')
  const kind = selection === 'survivor' && !couple ? 'retirement' : selection
  const [job, setJob] = useState(null)
  const [output, setOutput] = useState(null)
  const source = JSON.stringify(inputs)
  const active = job?.source === source && job.options.kind === kind
  const pending = active && !output
  const notices = [...new Set(output?.rows?.flatMap(row => row.notices ?? []) ?? [])]

  useEffect(() => {
    if (!active) return
    const worker = new Worker(new URL('./planning.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => setOutput(data)
    worker.onerror = () => setOutput({ error: 'Could not run the comparison. Please retry.' })
    worker.postMessage({ inputs: JSON.parse(job.source), options: job.options })
    return () => worker.terminate()
  }, [job, active])

  function run(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const options = { kind, deathOwner:form.get('deathOwner'), owner: form.get('owner') }
    if(kind==='roth') options.exitRate = Number(form.get('exitRate'))
    for (const field of ['legacy', 'cap', 'lump', 'year', 'essential', 'survivor', 'loss', 'carry']) {
      options[field] = Number(form.get(field))
    }
    setOutput(null)
    setJob({ source, options })
  }

  const jointGrid = couple && ['retirement', 'social', 'roth'].includes(kind)
  return (
    <section className="planning-study" aria-label="Strategy comparisons">
      <h2>Compare retirement strategies</h2>
      <form onSubmit={run} onChange={() => setJob(null)}>
        <label>Comparison
          <select value={kind} onChange={event => setSelection(event.target.value)}>
            {Object.entries(studies).filter(([key]) => key !== 'survivor' || couple).map(([key, title]) =>
              <option key={key} value={key}>{title}</option>)}
          </select>
        </label>
        {kind === 'harvest' ? <>
          <label>Sale year<input required type="number" name="year" min={start} max={end} defaultValue={start} /></label>
          <label>Opening loss carryforward ($)<input required type="number" name="carry" min={0} defaultValue={0} /></label>
          <label>New loss ($)<input required type="number" name="loss" min={1} /></label>
        </> : <label>Legacy goal ($ today)
          <input required type="number" name="legacy" defaultValue={0} min={0} />
        </label>}
        {kind==='social' && couple && <>
          <label>Survivor scenario<select name="deathOwner"><option value="">Use plan dates</option>
            <option value="primary">Primary dies in December</option><option value="spouse">Spouse dies in December</option>
          </select></label>
          <label>Death year (scenario assumes transfer to spouse)<input type="number" name="year" min={start} max={end} defaultValue={Math.min(start+10,end)} required /></label>
        </>}
        {kind === 'roth' && <label>Annual cap per person ($)
          <input required type="number" min={10} defaultValue={100000} name="cap" />
        </label>}
        {kind === 'roth' && <label>Estimated exit tax (%)
          <input required type="number" min={0} max={100} defaultValue={22} name="exitRate" />
        </label>}
        {kind === 'pension' && <>
          {couple && <label>Owner<select name="owner"><option value="primary">Primary</option><option value="spouse">Spouse</option></select></label>}
          <label>Rollover today ($)<input required type="number" min={1} name="lump" /></label>
        </>}
        {kind === 'spending' && <label>Essential share (%)<input required type="number" min={0} max={100} defaultValue={75} name="essential" /></label>}
        {kind === 'survivor' && <>
          <label>Year of death<input required type="number" name="year" min={start} max={end - 1} defaultValue={Math.min(start + 20, end - 1)} /></label>
          <label>Survivor spending (%)<input required type="number" name="survivor" min={0} max={100} defaultValue={75} /></label>
        </>}
        <button disabled={pending}>{pending ? 'Comparing…' : 'Compare'}</button>
        {pending && <button type="button" onClick={() => setJob(null)}>Cancel</button>}
      </form>
      <p>{descriptions[kind]} {jointGrid && 'Pairs show primary / spouse.'}</p>
      {active && output?.error && <p role="alert">{output.error}</p>}
      {active && output?.rows && kind === 'harvest' && <LossSchedule rows={output.rows} />}
      {active && output?.rows && kind !== 'harvest' && <>
        {notices.length > 0 && <details>
          <summary>Estimates use {notices.length} assumptions to review</summary>
          {notices.map(notice => <p key={notice}>{notice}</p>)}
        </details>}
        <p>Funding and legacy goals take priority in ranked comparisons. Ending assets use today’s dollars {kind==='roth'?'after estimated tax on pretax accounts':'before liquidation taxes'}. Other totals use nominal dollars across the projection. Tax includes modeled payroll taxes.</p>
        <div className="planning-scroll">
          <table>
            <thead><tr>{['Scenario', 'Funding', 'Ending assets', 'Unfunded', 'Tax', 'IRMAA', 'ACA credits', 'Spending'].map(title => <th key={title}>{title}</th>)}</tr></thead>
            <tbody>{output.rows.map(row => <tr key={row.label}>
              <th scope="row">{row.label}</th>
              {row.valid ? <>
                <td>{row.meetsGoal ? 'Met' : row.funded ? 'Legacy gap' : 'Shortfall'}</td>
                {[row.end, row.gap, row.tax, row.irmaa, row.aca, row.spending].map((value, i) => <td key={i}>{money.format(value)}</td>)}
              </> : <td colSpan={7}>Calculation unavailable</td>}
            </tr>)}</tbody>
          </table>
        </div>
      </>}
    </section>
  )
}

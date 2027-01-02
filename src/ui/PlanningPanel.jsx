import { useEffect, useState } from 'react'
import { getDisplayInputs, isCoupleMode, PROJECTION_START_YEAR } from '../finance/engine.js'
import { bestChoice, studies } from './planning.js'
import './PlanningPanel.css'
import { ageLabel, yearLabel } from './yearLabels.js'
import { ProjectionBlocker, ProjectionNotices } from './ProjectionNotices.jsx'
import { Fold } from './SectionRow.jsx'

const descriptions = {
  retirement: 'We compare retirement ages up to 75. We show the fewest years of work that could still cover your bills first. For a couple, we count both people’s years of work together. Pension dates stay the same.',
  social: 'We try starting Social Security at each age from 62 to 70. The choice that leaves you the most money comes first. If you already started, your start age stays the same.',
  roth: 'A Roth conversion moves money from a 401(k) or traditional IRA to a Roth account. You generally pay tax on the untaxed amount now. We compare yearly conversions from retirement until Social Security starts and show the option with the highest estimated after-tax portfolio value first.',
  cash: 'Compare withdrawal orders. “Use cash first” sets no cash aside. The other options use the cash reserve you set in Accounts & contributions.',
  spending: 'See what happens if you spend less. The “Big loss” rows show your investments dropping 30% in the first year of retirement.',
  pension: 'Compare getting your pension every year with taking one payment today and putting it all in a traditional IRA. Your employer can tell you the payment amount.',
  harvest: 'If you sell an investment for less than you paid, the loss can lower your taxes. Enter only losses on investments you owned for more than a year, outside retirement accounts.',
  survivor: 'Could one of you cover the bills on your own? This example assumes one spouse dies in December and the other inherits the retirement accounts.',
}

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })

function ChoicePreview({rows,kind,age,index,select}) {
  const now=rows[0], choice=rows[index]
  if (!choice) return null
  const forecast = row => !row.valid ? 'We couldn’t finish this estimate'
    : !row.funded ? 'Expenses exceed available funds' : row.meetsGoal ? 'Expenses and goal covered' : 'Expenses covered, below your goal'
  return <div className="planning-preview" aria-live="polite" aria-atomic="true">
    <div>
      <label>Compare your plan with
        <select value={index} onChange={e=>select(Number(e.target.value))}>
          {rows.slice(1).map((row,i)=><option key={i} value={i+1}>{row.label}</option>)}
        </select>
      </label>
      <p><strong>{now.label}</strong>: {forecast(now)}</p>
      <p><strong>{choice.label}</strong>: {forecast(choice)}</p>
    </div>
    <div className="planning-deltas">
      {[
        ['end',(kind==='roth'?'Estimated after-tax portfolio value':'Portfolio value')+' at age '+age,'Today’s dollars'],
        ['tax','Total taxes','Future dollars'],
        ['gap','Amount still needed','Future dollars'],
      ].map(([key,title,unit])=>{
        const delta=choice.valid && now.valid ? Math.round(choice[key]-now[key]) : null
        return <div key={key}>
          <div>{title}</div>
          <strong>{choice.valid?money.format(choice[key]):'—'}</strong>
          <div>{delta==null?'No comparison available':delta===0?'Same as your plan':money.format(Math.abs(delta))+(delta>0?' more':' less')}</div>
          <small>{unit}, now {now.valid?money.format(now[key]):'—'}</small>
        </div>
      })}
    </div>
  </div>
}

function YearField({inputs,min,max,defaultValue,children}) {
  const [year,setYear]=useState(defaultValue)
  return <label>{children}
    <input required type="number" name="year" min={min} max={max} defaultValue={defaultValue}
      onChange={event=>setYear(event.target.value)}/>
    <small aria-live="polite">{year>=min && year<=max ? ageLabel(year,inputs) : ''}</small>
  </label>
}

function LossSchedule({ rows, inputs }) {
  const savings = rows.reduce((sum, row) => sum + row.savings, 0)
  return <>
    <p role="status">{savings < 1 ? <b>This loss would not save you any federal tax. Your plan already shows no federal tax that it could lower.</b>
      : <><b>This could save about {money.format(savings)} in federal tax</b> over your whole plan.</>} You would still have {money.format(rows.at(-1).remaining)} of losses left to use.</p>
    <p>Losses first cancel out profits from other investments you sell. After that, they can lower your other income by up to $3,000 a year.</p>
    <Fold title="What this leaves out" value="State tax, benefit changes and wash sales">
      <p>If you buy the same or a very similar investment within 30 days before or after the sale, you usually can’t use the loss now. This is called a wash sale. <a href="https://www.irs.gov/publications/p550">IRS wash sale rules</a>, <a href="https://www.irs.gov/taxtopics/tc409">IRS loss rules</a></p>
      <p>This estimate keeps your income, sales and the taxed part of Social Security the same. It leaves out state tax, changes to benefits, and the extra tax you may owe later if you buy a replacement investment and it grows.</p>
    </Fold>
    <div className="planning-scroll" role="region" tabIndex={0} aria-label="Estimated tax reduction by year">
      <table>
        <thead><tr>{['Year', 'Profit from sales', 'Profit canceled out', 'Taken off other income', 'Losses left for later', 'Tax without this loss', 'Tax with this loss', 'Estimated tax reduction'].map(title => <th key={title}>{title}</th>)}</tr></thead>
        <tbody>{rows.map(row => <tr key={row.year}>
          <th scope="row">{yearLabel(row.year,inputs)}</th>
          {['gains', 'offset', 'deduction', 'remaining', 'beforeTax', 'tax', 'savings'].map(key => <td key={key}>{money.format(row[key])}</td>)}
        </tr>)}</tbody>
      </table>
    </div>
  </>
}

export default function PlanningPanel({ inputs, results, initialKind='retirement', onRoth, onGo, onSetting }) {
  const couple = isCoupleMode(inputs)
  const display = getDisplayInputs(inputs)
  const start = display.projectionStartYear ?? PROJECTION_START_YEAR
  const end = start + display.planThroughAge - display.currentAge
  const [selection, setSelection] = useState(initialKind)
  const kind = selection === 'survivor' && !couple ? 'retirement' : selection
  const [job, setJob] = useState(null)
  const [output, setOutput] = useState(null)
  const [choiceIndex, setChoiceIndex] = useState(1)
  const source = JSON.stringify(inputs)
  const active = job?.source === source && job.options.kind === kind
  const pending = active && !output
  const notices = [...new Set(output?.rows?.flatMap(row => row.notices ?? []) ?? [])]

  useEffect(() => {
    if (!active) return
    const worker = new Worker(new URL('./planning.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => setOutput(data)
    worker.onerror = () => setOutput({ error: 'We couldn’t finish the comparison. Please try again.' })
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
    setChoiceIndex(1)
    setOutput(null)
    setJob({ source, options })
  }

    const names = couple ? [inputs.couple.primary.name, inputs.couple.spouse.name] : []
  const best = active && output?.rows ? bestChoice(kind, output.rows, display.planThroughAge) : null
  const blocked = !results.summary.calculationValid || !results.yearlyData.length
  return (
    <section className="planning-study" data-page-view={kind} aria-label="Compare strategies">
      <h2>Pick one thing to compare</h2>
      {kind==='roth' && <div className="notice">
        <button type="button" className="primary-action" onClick={()=>onRoth('compare')}>Compare Roth options</button>
        <p>See yearly transfers and how you’d pay the taxes. Use the form below to test a specific annual limit.</p>
      </div>}
      <form onSubmit={run} onChange={() => setJob(null)}>
        <label>What do you want to compare?
          <select value={kind} onChange={event => setSelection(event.target.value)}>
            {Object.entries(studies).filter(([key]) => key !== 'survivor' || couple).map(([key, title]) =>
              <option key={key} value={key}>{title}</option>)}
          </select>
        </label>
        {kind === 'harvest' ? <>
          <YearField inputs={inputs} min={start} max={end} defaultValue={start}>Year you sell</YearField>
          <label>Unused losses from past tax returns ($)<input type="number" name="carry" min={0} placeholder="None" /></label>
          <label>Loss from this sale ($)<input required type="number" name="loss" min={1} /></label>
        </> : <label>How much would you like to leave behind? ($)
          <input type="number" name="legacy" placeholder="No target" min={0} />
        </label>}
        {kind==='social' && couple && <>
          <label>If one of you dies<select name="deathOwner"><option value="">Keep my plan as it is</option>
            <option value="primary">{names[0]} dies first</option><option value="spouse">{names[1]} dies first</option>
          </select></label>
          <YearField inputs={inputs} min={start} max={end} defaultValue={Math.min(start+10,end)}>Year of death, if you pick someone</YearField>
        </>}
        {kind === 'roth' && <label>Most to move each year, per person ($)
          <input required type="number" min={10} name="cap" />
        </label>}
        {kind === 'roth' && <label>Tax rate on what is left in the 401(k) and IRA (%)
          <input required type="number" min={0} max={100} defaultValue={22} name="exitRate" />
        </label>}
        {kind === 'pension' && <>
          {couple && <label>Whose pension?<select name="owner"><option value="primary">{names[0]}</option><option value="spouse">{names[1]}</option></select></label>}
          <label>One payment today ($)<input required type="number" min={1} name="lump" /></label>
        </>}
        {kind === 'spending' && (display.lifestyleBudget?.enabled
          ? <p>Essentials follow your retirement budget by age.</p>
          : <label>How much of your spending is essential (%)<input required type="number" min={0} max={100} defaultValue={75} name="essential" /></label>)}
        {kind === 'survivor' && <>
          <YearField inputs={inputs} min={start} max={end-1} defaultValue={Math.min(start+20,end-1)}>Year of death</YearField>
          <label>How much of your budget would the surviving spouse need? (%)<input required type="number" name="survivor" min={0} max={100} defaultValue={75} /></label>
        </>}
        <button className="primary-action" disabled={pending}>{pending ? 'Comparing…' : 'Compare'}</button>
        {pending && <button className="secondary-action" type="button" onClick={() => setJob(null)}>Cancel</button>}
      </form>
      <p>{descriptions[kind]} Your current plan stays the same.</p>
      {best && <p role="status"><b>{best}</b></p>}
      {blocked && <ProjectionBlocker {...{inputs,results,onSetting,onGo}}>Complete your plan to compare it with these options.</ProjectionBlocker>}
      {active && output?.error && !blocked && <p role="alert" className="notice" data-level="problem">{output.error}</p>}
      {active && output?.rows && kind === 'harvest' && <LossSchedule rows={output.rows} inputs={inputs}/>}
      {active && output?.rows && kind !== 'harvest' && <>
        <ChoicePreview rows={output.rows} kind={kind} age={display.planThroughAge} index={choiceIndex} select={setChoiceIndex}/>
        <div className="planning-scroll" role="region" tabIndex={0} aria-label="All choices compared with your plan">
          <table>
            <thead><tr>{['Choice', `Does the money last to age ${display.planThroughAge}?`, `Money left at age ${display.planThroughAge}`, 'Amount still needed', 'Total taxes', 'Medicare surcharges', 'Marketplace premium assistance', 'Total spending'].map(title => <th key={title}>{title}</th>)}</tr></thead>
            <tbody>{output.rows.map((row,index) => <tr key={row.label} className={index===choiceIndex ? 'planning-selected' : undefined}>
              <th scope="row">{row.label}{index===choiceIndex && <span className="sr-only"> (selected for comparison)</span>}</th>
              {row.valid ? <>
                <td>{row.meetsGoal ? 'Yes' : row.funded ? 'Yes, but below your goal' : 'No'}</td>
                {[row.end, row.gap, row.tax, row.irmaa, row.aca, row.spending].map((value, i) => <td key={i}>{money.format(value)}</td>)}
              </> : <td colSpan={7}>We couldn’t finish this estimate</td>}
            </tr>)}</tbody>
          </table>
        </div>
        <ProjectionNotices {...{inputs,results,notices,onSetting,onGo}}/>
        <p className="notice">“Money left at age {display.planThroughAge}” is at today’s prices{kind === 'roth' ? ', after estimated taxes on your remaining 401(k) and IRA balances' : '. Tax may still be due when it is taken out of a 401(k) or IRA'}. The other amounts are totals for all years combined in future dollars. Taxes include Social Security and Medicare tax taken from pay. This page never changes your plan.</p>
      </>}
    </section>
  )
}

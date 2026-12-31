/* One or two sentences for words people may not know, by saved field name or
   result name. HelpTip shows them. Say what it is, then where to find it or why
   the plan asks. Leave out names that explain themselves. Steps, limits and
   warnings stay on the page. The writing guide has the full rules. */
const requiredWithdrawals='Money you must take out of most pre-tax retirement accounts each year once you reach a certain age. Also called required minimum distributions (RMDs).';
const inheritedPlan='Some companies let the person who inherits a retirement account keep it invested instead of cashing out. This is called a Beneficiary Continuation Option (BCO). You can withdraw at any age without the 10% early-withdrawal penalty, but you usually still owe income tax, and you must take money out on a schedule. A spouse who moves the account into their own name loses this protection until age 59½.';
const marketplace='Health insurance you buy yourself through the Marketplace (healthcare.gov or your state’s site). You may get help with the price, depending on your income and family size.';
const surcharge='An extra monthly charge for Medicare if your income is above certain limits. Its official name is IRMAA.';
const cash='Money in checking, savings or high-yield savings accounts. It earns the interest rate you enter under “Interest on cash and savings accounts”.';
const medicareIncome='The income figure the government uses to decide on Marketplace premium assistance and Medicare surcharges. Its official name is MAGI. Moving money to a Roth raises it.';
const rothMove='Moving money from a pre-tax account to a Roth. You pay income tax on it that year. Later withdrawals can be tax-free if you follow the rules.';
const earlyPayments='A way to take money from a retirement account before 59½ without the 10% penalty. You agree to a fixed payment every year for 5 years or until 59½, whichever is longer. If you break the schedule, you owe the penalties you avoided. Check with a tax professional first. Its official name is SEPP, or rule 72(t).';

export const fieldHelp={
  // Accounts
  balanceCash:cash,
  cashReturn:'The yearly interest your bank pays. Look for “APY” on your savings account.',
  balanceTaxable:'Investments you hold outside retirement accounts. You may owe tax each year on interest and dividends, and on any profit when you sell.',
  balance401k:'Money that went in before you paid tax on it. Your statement may call it “pre-tax” or “traditional”. You’ll owe income tax when you take it out.',
  balanceRoth401k:'Money you’d already paid tax on when it went into your work plan. Your statement may call it “Roth 401(k)” or “designated Roth”.',
  balanceTradIra:'A retirement account you open yourself. Most people haven’t paid tax on this money yet, so they’ll owe income tax when they take it out. Include rollover IRAs.',
  balanceRoth:'A retirement account you open yourself with money you’ve already paid tax on. If you follow the withdrawal rules, everything comes out tax-free.',
  balanceHsa:'An account for health costs. You pay no tax on money you take out for eligible medical bills.',
  taxableBasisPct:'Cost basis is what you paid for your investments. When you sell, you may owe tax only on the gain above that amount. Your brokerage lists it on your statement or website.',
  rothBasis:'You can take out what you put in at any time without tax or a penalty. Different rules cover the growth, so the plan tracks the two separately.',
  tradIraBasis:'Contributions you didn’t deduct on your tax return. You won’t pay tax on that part again when you take it out. IRS Form 8606 keeps track of it.',
  contribMatch:'Money your employer adds when you save in the work plan. For example, some add 50 cents for each dollar you put in, up to a limit. HR can tell you the formula.',

  // Roth and work plan details
  rothFirstContributionYear:'The first tax year you put money in any Roth IRA, including money you moved from another account. Growth can come out tax-free once five tax years have passed and you’re 59½. An old statement or Form 5498 can show the year.',
  roth401kBasis:'What you paid in yourself, without any growth. You’ve already paid tax on it. Your plan’s website may call it “Roth contribution basis”.',
  roth401kFirstYear:'A work plan has its own five-year wait before growth can come out tax-free, separate from your Roth IRA. Your plan’s website or an old statement can show the year.',
  priorEmployerWages:'Use Box 3 (Social Security wages) on last year’s W-2 from this employer. If you earned more than a set limit, your extra contributions after 50 must be Roth.',
  rothCatchupAvailable:'After 50 you can add extra money, called catch-up contributions. If you earned more than a set limit last year, the extra must be Roth, so your plan has to offer a Roth choice.',
  currentEmployerPlan:'Leaving this employer in or after the year you turn 55 may let you use the money early without a penalty. While you still work there, required withdrawals from it can usually wait.',
  fivePercentOwner:'If you own more than 5% of the company, you can’t delay required withdrawals from its plan by working longer.',

  // Health
  hsaCoverage:'You can add money to an HSA only while you have a health plan that qualifies. Your plan’s summary or HR can tell you if yours does.',
  hsaPayroll:'Contributions taken from your pay usually skip Social Security and Medicare tax. Contributions you send in yourself don’t.',
  hsaQualifiedExpenses:'Costs the IRS lets you pay from an HSA tax-free, such as deductibles, prescriptions, dental work and glasses. IRS Publication 502 has a list.',
  useAcaSubsidyEstimate:marketplace,
  acaBenchmarkPremium:'The government bases your assistance on the price of this plan, even if you choose a different one. If you have Marketplace insurance now, Form 1095-A lists it.',

  // Income
  ssIncome:'The age you get your full Social Security benefit. It is 66 if you were born from 1943 to 1954, and rises to 67 if you were born in 1960 or later. Start earlier and you get less. Wait, up to age 70, and you get more.',
  ssCola:'A yearly raise in your benefit to help keep up with prices. Its official name is a cost-of-living adjustment.',
  pensionCola:'Some pensions go up each year to help keep up with prices. Many company pensions never do. Your plan’s summary will say.',
  ssPriorWithheldMonths:'If you start benefits early and earn over a yearly limit, Social Security holds some payments back. It raises your benefit at full retirement age to make up for those months.',
  ssIncludesSpousal:'A husband or wife may get up to half of the other person’s full benefit when that’s more than their own. The plan adds this for you unless you check the box.',
  survivorSsAnnual:'What a widow or widower can get based on the other person’s work record. Social Security can give you an estimate.',
  pensionSurvivorFraction:'Many pensions keep paying a husband or wife part of the amount, such as 50% or 75%. It depends on the choice made when the pension started.',

  // Taxes
  rmdStartAge:requiredWithdrawals,
  rothConversion:rothMove,
  taxableOrdinaryYield:'Interest and dividends taxed at the same rates as pay, as a share of the account. Your brokerage lists them each year on Form 1099.',
  taxableAnnualTaxDrag:'Funds sometimes sell investments at a profit and pass the tax bill to you, even if you sell nothing. This lowers your growth a little each year.',
  historicalMagi:'Medicare looks at your tax return from two years earlier to set your premiums. Add your adjusted gross income and tax-exempt interest from that year’s Form 1040.',
  irmaaApprovedMagi:'After a big change, such as retiring, you can ask Medicare to use a lower, more recent income. The request is Form SSA-44. Enter an amount only if they agreed.',
  qualifyingSurvivingSpouse:'For two years after a husband or wife dies, someone raising a dependent child may be able to keep the lower married tax rates.',
  useSepp:earlyPayments,
  seppRecaptureTax:'Breaking the schedule early brings back the 10% penalty on the payments you’ve already taken, plus interest.',

  // Growth and markets
  postReturn:'Often lower than the rate before you retire, because many people move some money into steadier investments.',
  portfolioVolatility:'Also called volatility or standard deviation. Stocks usually swing more than bonds.',
  flexibleSpending:'After a year when your portfolio value drops a lot, the plan spends less on everyday costs for one year. Set how big the drop and the cut are under “Possible spending and Social Security cuts”.',
  stockVolatility:'Also called volatility. In about two out of three years, growth lands within this many points of the average.',
  correlation:'Also called correlation. At 100%, stocks and bonds always rise and fall together. At 0%, one tells you nothing about the other. Below 0%, one tends to rise when the other falls.',
  seed:'The tests use made-up markets. The same starting number gives the same markets again, so you can compare two plans fairly.',

  // Estate
  exitRate:'The people who inherit your pre-tax accounts usually owe income tax as they take the money out. Enter the rate you expect them to pay.',
  settlementCosts:'The cost of closing an estate, such as court fees, a lawyer and a final tax return.',

  // Results, by the name of the yearly amount
  magi:medicareIncome, rmdAmount:requiredWithdrawals, irmaaSurcharge:surcharge, acaSubsidy:marketplace, conversion:rothMove,
  inheritedRmdAmount:'Most people who inherit a retirement account must take money out by a deadline, and some must take a set amount every year.',
  investmentTax:'An extra 3.8% tax on investment income when your income is above $250,000 (married filing jointly) or $200,000 (single).',
  federalGains:'Tax on the profit when you sell investments for more than you paid. The rate is often lower than the rate on pay.',
  realizedGain:'The profit from investments you sold that year. Growth you haven’t sold doesn’t count yet.',
  taxableSs:'Depending on your other income, up to 85% of your Social Security can count as income on your tax return.',
  ficaTax:'Social Security and Medicare tax taken from your pay. It’s separate from income tax.',
  qcd:'Money sent straight from your IRA to a charity. It can count toward your required withdrawal without adding to your taxable income. Also called a qualified charitable distribution (QCD).',
  recaptureTax:earlyPayments,
  earlyPenalty:'A 10% tax on most retirement account withdrawals before age 59½.',

  // Terms inside a sentence or heading
  inheritedPlan,
  ruleOf55:'If you leave your job in or after the year you turn 55, you can take money from that employer’s 401(k) or 403(b) without the 10% early-withdrawal penalty, if the plan allows it. It does not work for IRAs or accounts from past employers.',
};

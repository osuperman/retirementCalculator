// Nominal annual total returns in percent, S&P 500, 10-year Treasury, 3-month bills.
// https://pages.stern.nyu.edu/~adamodar/New_Home_Page/datafile/histretSP.html
const returns = {
  1928: [43.81, 0.84, 3.08],
  1929: [-8.3, 4.2, 3.16],
  1930: [-25.12, 4.54, 4.55],
  1931: [-43.84, -2.56, 2.31],
  1932: [-8.64, 8.79, 1.07],
  1933: [49.98, 1.86, 0.96],
  1934: [-1.19, 7.96, 0.28],
  1935: [46.74, 4.47, 0.17],
  1936: [31.94, 5.02, 0.17],
  1937: [-35.34, 1.38, 0.28],
  1938: [29.28, 4.21, 0.07],
  1939: [-1.1, 4.41, 0.05],
  1940: [-10.67, 5.4, 0.04],
  1941: [-12.77, -2.02, 0.13],
  1942: [19.17, 2.29, 0.34],
  1943: [25.06, 2.49, 0.38],
  1944: [19.03, 2.58, 0.38],
  1945: [35.82, 3.8, 0.38],
  1946: [-8.43, 3.13, 0.38],
  1947: [5.2, 0.92, 0.6],
  1948: [5.7, 1.95, 1.05],
  1949: [18.3, 4.66, 1.12],
  1950: [30.81, 0.43, 1.2],
  1951: [23.68, -0.3, 1.52],
  1952: [18.15, 2.27, 1.72],
  1953: [-1.21, 4.14, 1.89],
  1954: [52.56, 3.29, 0.94],
  1955: [32.6, -1.34, 1.72],
  1956: [7.44, -2.26, 2.62],
  1957: [-10.46, 6.8, 3.22],
  1958: [43.72, -2.1, 1.77],
  1959: [12.06, -2.65, 3.39],
  1960: [0.34, 11.64, 2.87],
  1961: [26.64, 2.06, 2.35],
  1962: [-8.81, 5.69, 2.77],
  1963: [22.61, 1.68, 3.16],
  1964: [16.42, 3.73, 3.55],
  1965: [12.4, 0.72, 3.95],
  1966: [-9.97, 2.91, 4.86],
  1967: [23.8, -1.58, 4.29],
  1968: [10.81, 3.27, 5.34],
  1969: [-8.24, -5.01, 6.67],
  1970: [3.56, 16.75, 6.39],
  1971: [14.22, 9.79, 4.33],
  1972: [18.76, 2.82, 4.06],
  1973: [-14.31, 3.66, 7.04],
  1974: [-25.9, 1.99, 7.85],
  1975: [37, 3.61, 5.79],
  1976: [23.83, 15.98, 4.98],
  1977: [-6.98, 1.29, 5.26],
  1978: [6.51, -0.78, 7.18],
  1979: [18.52, 0.67, 10.05],
  1980: [31.74, -2.99, 11.39],
  1981: [-4.7, 8.2, 14.04],
  1982: [20.42, 32.81, 11.09],
  1983: [22.34, 3.2, 8.95],
  1984: [6.15, 13.73, 9.92],
  1985: [31.24, 25.71, 7.72],
  1986: [18.49, 24.28, 6.15],
  1987: [5.81, -4.96, 5.96],
  1988: [16.54, 8.22, 6.89],
  1989: [31.48, 17.69, 8.39],
  1990: [-3.06, 6.24, 7.75],
  1991: [30.23, 15, 5.54],
  1992: [7.49, 9.36, 3.51],
  1993: [9.97, 14.21, 3.07],
  1994: [1.33, -8.04, 4.37],
  1995: [37.2, 23.48, 5.66],
  1996: [22.68, 1.43, 5.15],
  1997: [33.1, 9.94, 5.2],
  1998: [28.34, 14.92, 4.91],
  1999: [20.89, -8.25, 4.78],
  2000: [-9.03, 16.66, 6],
  2001: [-11.85, 5.57, 3.48],
  2002: [-21.97, 15.12, 1.64],
  2003: [28.36, 0.38, 1.03],
  2004: [10.74, 4.49, 1.4],
  2005: [4.83, 2.87, 3.22],
  2006: [15.61, 1.96, 4.85],
  2007: [5.48, 10.21, 4.48],
  2008: [-36.55, 20.1, 1.4],
  2009: [25.94, -11.12, 0.15],
  2010: [14.82, 8.46, 0.14],
  2011: [2.1, 16.04, 0.05],
  2012: [15.89, 2.97, 0.09],
  2013: [32.15, -9.1, 0.06],
  2014: [13.52, 10.75, 0.03],
  2015: [1.38, 1.28, 0.05],
  2016: [11.77, 0.69, 0.32],
  2017: [21.61, 2.8, 0.95],
  2018: [-4.23, -0.02, 1.97],
  2019: [31.21, 9.64, 2.11],
  2020: [18.02, 11.33, 0.36],
  2021: [28.47, -4.42, 0.04],
  2022: [-18.04, -17.83, 2.09],
  2023: [26.06, 3.88, 5.28],
  2024: [24.88, -1.64, 5.18],
  2025: [17.78, 7.8, 4.21],
};
export const stressYears = [1973, 2000, 2008, 2022];

// December CPI-U, US city average, unadjusted, 1927–2025. Pair each calendar
// return with December-to-December inflation. BLS via https://fred.stlouisfed.org/series/CPIAUCNS
const decemberCpi = [
  17.3, 17.1, 17.2, 16.1, 14.6, 13.1, 13.2, 13.4, 13.8, 14,
  14.4, 14, 14, 14.1, 15.5, 16.9, 17.4, 17.8, 18.2, 21.5,
  23.4, 24.1, 23.6, 25, 26.5, 26.7, 26.9, 26.7, 26.8, 27.6,
  28.4, 28.9, 29.4, 29.8, 30, 30.4, 30.9, 31.2, 31.8, 32.9,
  33.9, 35.5, 37.7, 39.8, 41.1, 42.5, 46.2, 51.9, 55.5, 58.2,
  62.1, 67.7, 76.7, 86.3, 94, 97.6, 101.3, 105.3, 109.3, 110.5,
  115.4, 120.5, 126.1, 133.8, 137.9, 141.9, 145.8, 149.7, 153.5, 158.6,
  161.3, 163.9, 168.3, 174, 176.7, 180.9, 184.3, 190.3, 196.8, 201.8,
  210.036, 210.228, 215.949, 219.179, 225.672, 229.601, 233.049, 234.812, 236.525, 241.432,
  246.524, 251.233, 256.974, 260.474, 278.802, 296.797, 306.746, 315.605, 324.054,
];
export function historicalInflation(year) {
  const i = year - 1927;
  if (!(i>=1 && i<decemberCpi.length)) throw new RangeError('Historical inflation year is unavailable');
  return decemberCpi[i]/decemberCpi[i-1]-1;
}

export function historicalStarts(duration) {
  return Object.keys(returns).map(Number).filter(year => duration > 0 && returns[year + duration - 1]);
}

export function withHorizon(inputs, years) {
  if (!years) return inputs;
  const extend = person => ({ ...person, planThroughAge: person.planThroughAge + years });
  if (inputs.mode !== 'couple') return extend(inputs);
  const {primary, spouse} = inputs.couple;
  return {...inputs, couple: {...inputs.couple, primary: extend(primary), spouse: extend(spouse)}};
}

export function marketGenerator(plan, settings, working) {
  let state = Number(settings.seed) >>> 0;
  const uniform = settings.seed == null ? Math.random : () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return (state + .5) / 4294967296;
  };
  const normal = () => Math.sqrt(-2 * Math.log(1-uniform())) * Math.cos(2*Math.PI*uniform());
  const weight = settings.stockWeight ?? .6;
  const correlation = settings.correlation ?? .15;
  const mix = (stock, bond) => stock*weight + bond*(1-weight);
    const volatility = plan.portfolioVolatility ?? .09;
  // matchPlan keeps the gap between stocks and bonds, and moves both so that the
  // mix grows and swings as much as the plan's own savings do.
  const {stockVol = 0, bondVol = 0} = settings;
  const mixVol = Math.sqrt((weight*stockVol)**2 + ((1-weight)*bondVol)**2 + 2*weight*(1-weight)*correlation*stockVol*bondVol);
  const volScale = settings.matchPlan && mixVol > 0 ? volatility/mixVol : 1;
  const episode = Number(settings.episode);
  return years => {
    const extension = Math.floor(uniform() * (1 + (settings.extraYears ?? 0)));
    let deflator = 1, ssIndex = 1;
    let statutoryBase = 1;
    const start = plan.projectionStartYear ?? new Date().getFullYear();
    const anchor = Math.max(2027,start);
    const advance = rate => {
      deflator *= Math.max(.01,1+rate);
      ssIndex = Math.max(ssIndex,deflator);
    };
    const marketPath = Array.from({length: years + extension}, (_, index) => {
      const mean = index < working ? plan.preReturn : plan.postReturn;
      const year = start+index;
      if (year<=anchor) statutoryBase = deflator;
      const indexRate = year>anchor ? (deflator/statutoryBase)**(1/(year-anchor))-1 : plan.inflation;
      const row = { inflationFactor: deflator, ssIndex, indexRate, returnRate: mean, cashRate: plan.cashReturn };
      if (episode) {
        const offset = index-working;
        const historical = offset >= 0 && (settings.fullHistory || offset < 3) && returns[episode+offset];
        if (historical) {
          const [stock, bond, cash] = historical.map(rate => rate / 100);
          Object.assign(row, {stockRate: stock, bondRate: bond, cashRate: cash, returnRate: mix(stock, bond)});
        }
        advance(historical && !settings.constantInflation ? historicalInflation(episode+offset) : plan.inflation);
        return row;
      }
      const stockShock = normal();
      // Optional common scale produces Student t(5) shocks with unit variance.
      const scale = settings.fatTails
        ? Math.sqrt(3 / Array.from({length: 5}, normal).reduce((sum,x) => sum+x*x,0)) : 1;
      if (settings.assets) {
        const bondShock = stockShock*correlation + normal()*Math.sqrt(1-correlation**2);
        const priceShock = -.25*bondShock + Math.sqrt(1-.25**2)*normal();
                const shift = settings.matchPlan ? mean - mix(settings.stockMean, settings.bondMean) : 0;
        row.stockRate = Math.max(-1, settings.stockMean + shift + stockVol*volScale*stockShock*scale);
        row.bondRate = Math.max(-1, settings.bondMean + shift + bondVol*volScale*bondShock*scale);
        row.returnRate = mix(row.stockRate, row.bondRate);
        row.cashRate = Math.max(0, plan.cashReturn + settings.cashVol*(.5*priceShock + Math.sqrt(.75)*normal()));
        advance(plan.inflation + settings.inflationVol*priceShock);
      } else {
        row.returnRate = Math.max(-1, mean + stockShock*volatility*scale);
        advance(plan.inflation);
      }
      return row;
    });
    return {marketPath, extension, deflator};
  };
}

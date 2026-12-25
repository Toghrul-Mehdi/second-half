// Every balance number that shapes the economy. Change here, then run `npm run balance`.
export const CFG = {
  // One game day lasts dayMs of real time. After a long break the world catches up by at most awayDays, then waits.
  clock: { dayMs: 10 * 60000, awayDays: 48 },
  startBalance: 10000,
  currencies: { AZN: '₼', USD: '$', EUR: '€' },
  debtCrisis: 100000,
  debtWarning: 75000,
  living: { food: 10, fuelWeekly: 28, utilities: 90, media: 20 },
  arrearsWeekly: 0.02,

  bet: {
    boostMin: 1.05, boostMax: 1.075, minStake: 1, maxLegs: 12, maxPayout: 500000,
    pctMax: 25, tierCap: { 1: 5000, 2: 2500, 3: 1000 }, outrightCap: 1500,
  },
  virtual: { pctMax: 10, cap: { horse: 2000, dogs: 2000, nova: 500 }, raceReturn: 0.93 },
  ad: { reward: 500, perDay: 3 },

  company: { name: 'Meridian Vale Group', price: 5000000, revenue: 21900000, opex: 12500000, salaries: 6600000 },
  stockFee: 0.005,
  shark: { weekly: 0.10, penalty: 0.15, daily: 0.02 },
  pawn: { ltv: 0.5, fee: 0.12, days: 30 },

  therapy: 45, gymMonthly: 30,
};

// Status rises with net worth. `mult` raises competition stake caps.
export const STATUS = [
  { min: -Infinity, name: 'Dismissed', mult: 1 },
  { min: 22000, name: 'Survivor', mult: 1 },
  { min: 50000, name: 'Hustler', mult: 1.5 },
  { min: 150000, name: 'Entrepreneur', mult: 2.5 },
  { min: 600000, name: 'Investor', mult: 5 },
  { min: 2500000, name: 'Tycoon', mult: 10 },
];
export const CHAIR = { name: 'Chairman', mult: 20 };

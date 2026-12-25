export const BUSINESSES = [
  // id, name, tier, icon, price, revenue, operating costs, salaries (per year)
  ['kiosk', 'Corner kiosk', 1, 'store', 5000, 36500, 15700, 7700],
  ['carwash', 'Car wash', 1, 'car', 9000, 65700, 19000, 24100],
  ['truck', 'Food truck', 1, 'food', 16000, 102200, 35700, 30000],
  ['laundry', 'Laundrette', 1, 'shirt', 22000, 109500, 38500, 25000],
  ['cafe', 'Café', 2, 'cup', 32000, 182500, 60500, 62000],
  ['restaurant', 'Restaurant', 2, 'food', 75000, 438000, 170000, 148000],
  ['minimarket', 'Minimarket', 2, 'cart', 110000, 730000, 460000, 110000],
  ['fitness', 'Fitness club', 2, 'gym', 160000, 511000, 131000, 165000],
  ['supermarket', 'Supermarket', 3, 'cart', 380000, 2920000, 2040000, 410000],
  ['hotel', 'Hotel', 3, 'bed', 750000, 2190000, 790000, 700000],
  ['realty', 'Real estate agency', 3, 'home', 900000, 2555000, 900000, 1055000],
  ['construction', 'Construction company', 3, 'crane', 1200000, 5475000, 3300000, 1400000],
  ['manufacturing', 'Furniture manufacturer', 4, 'factory', 2200000, 8030000, 4900000, 1800000],
  ['factory', 'Electronics factory', 4, 'factory', 3500000, 12775000, 7600000, 3150000],
  ['tech', 'Technology company', 4, 'chip', 4200000, 10950000, 3400000, 5200000],
  ['logistics', 'Logistics corporation', 5, 'truck', 9500000, 36500000, 22300000, 9200000],
  ['holding', 'Holding company', 5, 'tower', 15000000, 43800000, 21000000, 15300000],
].map(([id, name, tier, icon, price, revenue, opex, salaries]) => ({ id, name, tier, icon, price, revenue, opex, salaries }));
export const TIERS = ['', 'Small', 'Medium', 'Large', 'Major corporation', 'Conglomerate'];
export const BIZ_NAMES = ['Lantern', 'Bluegate', 'Northside', 'Amber', 'Juniper', 'Harbor', 'Copperline', 'Saffron', 'Kestrel', 'Willow', 'Granite', 'Orchard', 'Meadow', 'Silverbay', 'Falcon', 'Cobalt'];

export const RENTALS = [
  { id: 'room', name: 'Room in a shared flat', area: 'Lower Quay', rent: 250, comfort: 0, tier: 0 },
  { id: 'studio', name: 'Studio flat', area: 'Tannery Row', rent: 450, comfort: 3, tier: 0 },
  { id: 'flat', name: 'Two-room flat', area: 'Linden Park', rent: 800, comfort: 6, tier: 1 },
  { id: 'town', name: 'Townhouse', area: 'Bellmere', rent: 1500, comfort: 9, tier: 2 },
];
export const HOMES = [
  { id: 'h1', name: 'Compact studio', area: 'Lower Quay', price: 38000, upkeep: 45, comfort: 4, tier: 0 },
  { id: 'h2', name: 'City flat', area: 'Tannery Row', price: 72000, upkeep: 80, comfort: 7, tier: 1 },
  { id: 'h3', name: 'Family flat', area: 'Linden Park', price: 135000, upkeep: 130, comfort: 9, tier: 1 },
  { id: 'h4', name: 'Garden townhouse', area: 'Bellmere', price: 260000, upkeep: 240, comfort: 12, tier: 2 },
  { id: 'h5', name: 'Lake house', area: 'Stillwater', price: 480000, upkeep: 420, comfort: 14, tier: 3 },
  { id: 'h6', name: 'Penthouse', area: 'Crown Heights', price: 950000, upkeep: 900, comfort: 17, tier: 3 },
  { id: 'h7', name: 'Hillside villa', area: 'Cedar Ridge', price: 1900000, upkeep: 1700, comfort: 19, tier: 4 },
  { id: 'h8', name: 'Coastal estate', area: 'Point Aurelia', price: 4200000, upkeep: 3600, comfort: 22, tier: 4 },
];

export const CARS = [
  ['Lada', 'Niva', 14000], ['Fiat', 'Panda', 16000], ['Hyundai', 'Elantra', 22000], ['Ford', 'Focus', 23000],
  ['Toyota', 'Corolla', 24000], ['Honda', 'Civic', 25500], ['Skoda', 'Octavia', 27000], ['Volkswagen', 'Golf', 28000],
  ['Kia', 'Sportage', 31000], ['Tesla', 'Model 3', 43000], ['BMW', '320i', 46000], ['Mercedes-Benz', 'C 200', 50000],
  ['Audi', 'A6', 60000], ['Lexus', 'RX', 62000], ['Land Rover', 'Range Rover', 110000], ['Porsche', '911', 125000],
].map(([make, model, base], id) => ({ id, make, model, base }));

export const ITEMS = [
  { id: 'bike', name: 'City bicycle', icon: 'bike', price: 350, joy: 1 },
  { id: 'console', name: 'Games console', icon: 'pad', price: 450, joy: 2 },
  { id: 'tv', name: 'Television', icon: 'tv', price: 500, joy: 1 },
  { id: 'guitar', name: 'Acoustic guitar', icon: 'music', price: 500, joy: 2 },
  { id: 'sofa', name: 'Good sofa', icon: 'sofa', price: 700, joy: 2 },
  { id: 'camera', name: 'Camera', icon: 'camera', price: 800, joy: 1 },
  { id: 'laptop', name: 'Laptop', icon: 'laptop', price: 900, joy: 1 },
  { id: 'coat', name: 'Tailored coat', icon: 'shirt', price: 1100, joy: 1 },
  { id: 'watch', name: 'Steel watch', icon: 'clock', price: 1200, joy: 1 },
  { id: 'chain', name: 'Gold chain', icon: 'ring', price: 1800, joy: 1 },
  { id: 'painting', name: 'Original painting', icon: 'art', price: 5000, joy: 3 },
  { id: 'ring', name: 'Diamond ring', icon: 'ring', price: 9000, joy: 1 },
  { id: 'lux', name: 'Luxury watch', icon: 'clock', price: 14000, joy: 2 },
];

// symbol, name, sector, opening price, million shares, yearly drift, yearly volatility
export const STOCKS = [
  ['NVLT', 'Novalight Energy', 'Energy', 42.5, 310, 0.11, 0.32], ['ORCA', 'Orcane Shipping', 'Transport', 18.2, 520, 0.05, 0.38],
  ['QBIT', 'Qubitry Systems', 'Technology', 96.4, 210, 0.19, 0.55], ['HRTH', 'Hearthstead Homes', 'Property', 31.7, 400, 0.06, 0.24],
  ['VELA', 'Velaris Air', 'Travel', 12.9, 690, -0.04, 0.48], ['GRNR', 'Greenroot Foods', 'Food', 54.1, 260, 0.07, 0.18],
  ['MEDX', 'Medaxis Labs', 'Health', 73.8, 180, 0.13, 0.42], ['PXLR', 'Pixelore Studios', 'Entertainment', 27.3, 240, 0.02, 0.52],
  ['IRNW', 'Ironwick Steel', 'Industry', 22.6, 610, -0.02, 0.30], ['LUMO', 'Lumora Retail', 'Retail', 38.9, 350, 0.04, 0.26],
  ['BNQE', 'Banque Estrel', 'Finance', 61.2, 440, 0.08, 0.22], ['AQUA', 'Aquaterra Utilities', 'Utilities', 47.5, 500, 0.05, 0.13],
  ['DRFT', 'Driftline Motors', 'Automotive', 15.4, 720, -0.09, 0.60], ['SKYF', 'Skyforge Robotics', 'Technology', 118.0, 95, 0.16, 0.58],
  ['OLDW', 'Oldwater Press', 'Media', 8.7, 330, -0.14, 0.36], ['TRVN', 'Trevane Mining', 'Materials', 34.8, 280, 0.03, 0.44],
].map(([sym, name, sector, open, shares, drift, vol]) => ({ sym, name, sector, open, shares, drift, vol }));

export const FIRST = {
  f: ['Lena', 'Mira', 'Sabel', 'Odette', 'Nadia', 'Iris', 'Tamsin', 'Yara', 'Vesna', 'Clea', 'Rosalind', 'Ayla', 'Petra', 'Noor', 'Juna', 'Selma'],
  m: ['Marek', 'Tobin', 'Idris', 'Casper', 'Rafiq', 'Joren', 'Emil', 'Dario', 'Kenan', 'Oskar', 'Leif', 'Silas', 'Anton', 'Bram', 'Teo', 'Viktor'],
};
export const LAST = ['Hollis', 'Varga', 'Ostrander', 'Kelmar', 'Dravic', 'Fenwick', 'Marlowe', 'Sorrel', 'Tarrin', 'Quill', 'Bexley', 'Orlan', 'Castell', 'Renner', 'Ashby', 'Volk', 'Lindqvist', 'Moreau'];
export const JOBS = [['Nurse', 2600], ['Mechanic', 2200], ['Teacher', 2300], ['Chef', 2100], ['Software tester', 3400], ['Taxi driver', 1700], ['Accountant', 3600], ['Photographer', 1900], ['Electrician', 2700], ['Barista', 1400], ['Architect', 4200], ['Musician', 1300], ['Lawyer', 5200], ['Shop manager', 2400]];

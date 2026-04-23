const fs = require('fs');
const path = require('path');

// Years: 2021-2033
const years = [2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

const regions = {
  'North America': ['U.S.', 'Canada'],
  'Europe': ['U.K.', 'Germany', 'Italy', 'France', 'Spain', 'Russia', 'Rest of Europe'],
  'Asia Pacific': [
    'China',
    'India',
    'Vietnam',
    'Japan',
    'South Korea',
    'ASEAN',
    'Australia',
    'Rest of Asia Pacific',
  ],
  'Latin America': ['Brazil', 'Argentina', 'Mexico', 'Rest of Latin America'],
  'Middle East': ['GCC', 'Rest of Middle East'],
  Africa: ['North Africa', 'Central Africa', 'South Africa'],
};

const regionBaseValues = {
  'North America': 120,
  'Europe': 90,
  'Asia Pacific': 50,
  'Latin America': 20,
  'Middle East': 8,
  Africa: 7,
};

const countryShares = {
  'North America': { 'U.S.': 0.82, 'Canada': 0.18 },
  'Europe': {
    'U.K.': 0.18,
    'Germany': 0.22,
    'Italy': 0.12,
    'France': 0.16,
    'Spain': 0.1,
    'Russia': 0.08,
    'Rest of Europe': 0.14,
  },
  'Asia Pacific': {
    China: 0.26,
    India: 0.12,
    Vietnam: 0.05,
    Japan: 0.24,
    'South Korea': 0.11,
    ASEAN: 0.09,
    Australia: 0.06,
    'Rest of Asia Pacific': 0.07,
  },
  'Latin America': { Brazil: 0.45, Argentina: 0.15, Mexico: 0.25, 'Rest of Latin America': 0.15 },
  'Middle East': { GCC: 0.52, 'Rest of Middle East': 0.48 },
  Africa: { 'North Africa': 0.35, 'Central Africa': 0.3, 'South Africa': 0.35 },
};

const regionGrowthRates = {
  'North America': 0.072,
  'Europe': 0.065,
  'Asia Pacific': 0.095,
  'Latin America': 0.08,
  'Middle East': 0.07,
  Africa: 0.07,
};

/** Leaf paths. Shares sum to 1 within each segment type. g = multiplier on region/country CAGR. */
const leafDefinitions = [
  { st: 'By Product Format', path: ['Toothpaste', 'Paste/Cream Toothpaste'], share: 0.12, g: 1.0 },
  { st: 'By Product Format', path: ['Toothpaste', 'Gel Toothpaste'], share: 0.12, g: 1.03 },
  {
    st: 'By Product Format',
    path: ['Toothpaste', 'Toothpowder / Powder-to-Paste Dentifrice'],
    share: 0.08,
    g: 1.12,
  },
  {
    st: 'By Product Format',
    path: ['Toothpaste', 'Toothpaste Tablets / Solid Dentifrice'],
    share: 0.1,
    g: 1.15,
  },
  {
    st: 'By Product Format',
    path: ['Toothpaste', 'Prescription / Professional-use Toothpaste'],
    share: 0.13,
    g: 1.01,
  },
  {
    st: 'By Product Format',
    path: ['Mouthwash', 'Ready-to-Use Mouthwash / Oral Rinse'],
    share: 0.15,
    g: 0.99,
  },
  {
    st: 'By Product Format',
    path: ['Mouthwash', 'Concentrated Mouthwash / Dilution-based Rinse'],
    share: 0.1,
    g: 1.04,
  },
  {
    st: 'By Product Format',
    path: ['Mouthwash', 'Mouthwash Tablets / Dissolvable Rinse Formats'],
    share: 0.1,
    g: 1.14,
  },
  {
    st: 'By Product Format',
    path: ['Mouthwash', 'Prescription / Professional-use Mouthwash'],
    share: 0.1,
    g: 1.01,
  },

  { st: 'By Primary Benefit Positioning', path: ['Daily Preventive Care'], share: 0.22, g: 0.98 },
  { st: 'By Primary Benefit Positioning', path: ['Cosmetic Oral Care'], share: 0.18, g: 1.02 },
  {
    st: 'By Primary Benefit Positioning',
    path: ['Therapeutic / Condition-Specific Oral Care'],
    share: 0.2,
    g: 1.05,
  },
  { st: 'By Primary Benefit Positioning', path: ['Natural / Clean-Label Oral Care'], share: 0.16, g: 1.1 },
  { st: 'By Primary Benefit Positioning', path: ['Pediatric Oral Care'], share: 0.12, g: 1.06 },
  {
    st: 'By Primary Benefit Positioning',
    path: ['Specialized Lifestyle / Niche Oral Care'],
    share: 0.12,
    g: 1.08,
  },

  { st: 'By Consumer Group', path: ['Infants & Toddlers (0–3 years)'], share: 0.05, g: 1.12 },
  { st: 'By Consumer Group', path: ['Children (4–12 years)'], share: 0.15, g: 1.05 },
  { st: 'By Consumer Group', path: ['Teenagers (13–17 years)'], share: 0.1, g: 1.03 },
  { st: 'By Consumer Group', path: ['Adults (18–64 years)'], share: 0.55, g: 0.98 },
  { st: 'By Consumer Group', path: ['Seniors (65+ years)'], share: 0.15, g: 1.04 },

  { st: 'By Price Positioning', path: ['Economy / Mass'], share: 0.4, g: 0.99 },
  { st: 'By Price Positioning', path: ['Mid-range'], share: 0.38, g: 1.0 },
  { st: 'By Price Positioning', path: ['Premium'], share: 0.22, g: 1.06 },

  { st: 'By Distribution Channel', path: ['Offline', 'Hypermarkets & Supermarkets'], share: 0.1, g: 0.98 },
  { st: 'By Distribution Channel', path: ['Offline', 'Convenience Stores / General Trade'], share: 0.1, g: 1.0 },
  { st: 'By Distribution Channel', path: ['Offline', 'Pharmacies / Drugstores'], share: 0.1, g: 1.02 },
  {
    st: 'By Distribution Channel',
    path: ['Offline', 'Specialty Beauty & Personal Care Stores'],
    share: 0.09,
    g: 1.04,
  },
  { st: 'By Distribution Channel', path: ['Offline', 'Dental Clinics / Professional Channel'], share: 0.09, g: 1.01 },
  { st: 'By Distribution Channel', path: ['Offline', 'Direct Selling / Institutional Sales'], share: 0.07, g: 1.0 },
  { st: 'By Distribution Channel', path: ['Online', 'Brand-owned Websites / D2C'], share: 0.1, g: 1.08 },
  { st: 'By Distribution Channel', path: ['Online', 'E-commerce Marketplaces'], share: 0.09, g: 1.07 },
  { st: 'By Distribution Channel', path: ['Online', 'Online Pharmacies'], share: 0.09, g: 1.1 },
  { st: 'By Distribution Channel', path: ['Online', 'Quick Commerce / On-demand Platforms'], share: 0.09, g: 1.12 },
  {
    st: 'By Distribution Channel',
    path: ['Online', 'Subscription / Auto-replenishment Models'],
    share: 0.08,
    g: 1.09,
  },
];

const segmentTypes = [...new Set(leafDefinitions.map((r) => r.st))];

const volumePerMillionUSD = 2.1;

let seed = 42;
function seededRandom() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}

function addNoise(value, noiseLevel = 0.03) {
  return value * (1 + (seededRandom() - 0.5) * 2 * noiseLevel);
}

function roundTo1(val) {
  return Math.round(val * 10) / 10;
}

function roundToInt(val) {
  return Math.round(val);
}

function generateTimeSeries(baseValue, growthRate, roundFn) {
  const series = {};
  for (let i = 0; i < years.length; i++) {
    const year = years[i];
    const rawValue = baseValue * (1 + growthRate) ** i;
    series[year] = roundFn(addNoise(rawValue));
  }
  return series;
}

function setDeepPath(node, pathArr, value) {
  if (pathArr.length === 1) {
    node[pathArr[0]] = value;
    return;
  }
  const [head, ...rest] = pathArr;
  if (!node[head]) node[head] = {};
  setDeepPath(node[head], rest, value);
}

function validateLeafShares() {
  const bySt = {};
  for (const row of leafDefinitions) {
    bySt[row.st] = (bySt[row.st] || 0) + row.share;
  }
  for (const [st, s] of Object.entries(bySt)) {
    if (Math.abs(s - 1) > 1e-5) {
      throw new Error(`Leaf shares for "${st}" sum to ${s}, expected 1`);
    }
  }
}

function addByRegionData(data, regionName, countries, regionBase, regionGrowth, roundFn) {
  if (!data[regionName]) return;
  data[regionName]['By Region'] = {};
  data[regionName]['By Region'][regionName] = {};
  for (const country of countries) {
    const cShare = countryShares[regionName][country];
    const cGrowth = regionGrowth * (1 + (seededRandom() - 0.5) * 0.04);
    data[regionName]['By Region'][regionName][country] = generateTimeSeries(
      regionBase * cShare,
      cGrowth,
      roundFn
    );
  }
}

function addCountryByRegionData(data, country, regionName, countryBase, countryGrowth, roundFn) {
  if (!data[country]) return;
  data[country]['By Region'] = {};
  data[country]['By Region'][regionName] = {};
  data[country]['By Region'][regionName][country] = generateTimeSeries(
    countryBase * (1 + (seededRandom() - 0.5) * 0.02),
    countryGrowth,
    roundFn
  );
}

function generateData(isVolume) {
  validateLeafShares();
  const data = {};
  const roundFn = isVolume ? roundToInt : roundTo1;
  const mult = isVolume ? volumePerMillionUSD : 1;

  for (const [regionName, countries] of Object.entries(regions)) {
    const regionBase = regionBaseValues[regionName] * mult;
    const regionGrowth = regionGrowthRates[regionName];

    data[regionName] = {};
    for (const st of segmentTypes) {
      data[regionName][st] = {};
    }
    for (const leaf of leafDefinitions) {
      const segGrowth = regionGrowth * leaf.g;
      const segBase = regionBase * leaf.share;
      setDeepPath(data[regionName][leaf.st], leaf.path, generateTimeSeries(segBase, segGrowth, roundFn));
    }

    data[regionName]['By Country'] = {};
    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const cGrowth = regionGrowth * (1 + (seededRandom() - 0.5) * 0.06);
      data[regionName]['By Country'][country] = generateTimeSeries(regionBase * cShare, cGrowth, roundFn);
    }
    addByRegionData(data, regionName, countries, regionBase, regionGrowth, roundFn);

    for (const country of countries) {
      const cShare = countryShares[regionName][country];
      const countryBase = regionBase * cShare;
      const countryGrowth = regionGrowth * (1 + (seededRandom() - 0.5) * 0.04);

      data[country] = { 'By Country': {} };
      for (const st of segmentTypes) {
        data[country][st] = {};
      }
      for (const leaf of leafDefinitions) {
        const shareVar = 1 + (seededRandom() - 0.5) * 0.1;
        const segGrowth = countryGrowth * leaf.g;
        const segBase = countryBase * leaf.share * shareVar;
        setDeepPath(data[country][leaf.st], leaf.path, generateTimeSeries(segBase, segGrowth, roundFn));
      }
      data[country]['By Country'] = {
        [country]: generateTimeSeries(
          countryBase * (1 + (seededRandom() - 0.5) * 0.02),
          countryGrowth,
          roundFn
        ),
      };
      addCountryByRegionData(data, country, regionName, countryBase, countryGrowth, roundFn);
    }
  }

  return data;
}

const outDir = path.join(__dirname, 'public', 'data');
seed = 42;
const valueData = generateData(false);
seed = 7777;
const volumeData = generateData(true);

fs.writeFileSync(path.join(outDir, 'value.json'), JSON.stringify(valueData, null, 2));
fs.writeFileSync(path.join(outDir, 'volume.json'), JSON.stringify(volumeData, null, 2));

console.log('Generated value.json and volume.json');
console.log('Segment types in data:', segmentTypes);
console.log('By Region on North America:', Object.keys(valueData['North America']['By Region'] || {}));

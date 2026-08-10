const BASE_URL = '/api/financials'

async function fetchJson(url, fallbackMessage) {
  const res = await fetch(url)
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }))
    throw new Error(err.detail || fallbackMessage || `Request failed: ${res.status}`)
  }
  return res.json()
}

function buildParams(params) {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (Array.isArray(value)) {
      value
        .filter(item => item !== undefined && item !== null && item !== '')
        .forEach(item => search.append(key, item))
    } else if (value !== undefined && value !== null && value !== '') {
      search.set(key, value)
    }
  })
  return search
}

export async function fetchEpsRanking(options = {}) {
  const params = buildParams({
    year: options.year,
    quarter: options.quarter,
    market: options.market ?? 'all',
    industry_group: options.industryGroup,
    eps_type: options.epsType ?? 'ytd',
    profitable_only: options.profitableOnly ?? false,
    ordering: options.ordering ?? 'desc',
    limit: options.limit ?? 50,
    page: options.page ?? 1,
  })
  return fetchJson(`${BASE_URL}/eps-ranking?${params}`, 'EPS 排行取得失敗')
}

export async function fetchPeRanking(options = {}) {
  const params = buildParams({
    market: options.market ?? 'all',
    industry_group: options.industryGroup,
    ordering: options.ordering ?? 'asc',
    limit: options.limit ?? 50,
    page: options.page ?? 1,
  })
  return fetchJson(`${BASE_URL}/pe-ranking?${params}`, '本益比排行取得失敗')
}

export async function fetchIndustryGroups() {
  return fetchJson(`${BASE_URL}/industry-groups`, '產業分群取得失敗')
}

export async function fetchEpsHistory(stockIdentifier, options = {}) {
  const params = buildParams({
    market: options.market ?? 'all',
    limit: options.limit ?? 12,
  })
  return fetchJson(
    `${BASE_URL}/stocks/${encodeURIComponent(stockIdentifier)}/eps-history?${params}`,
    'EPS 歷史取得失敗',
  )
}

export async function fetchBalanceSheetHistory(stockIdentifier, options = {}) {
  const params = buildParams({
    market: options.market ?? 'all',
    limit: options.limit ?? 8,
  })
  return fetchJson(
    `${BASE_URL}/stocks/${encodeURIComponent(stockIdentifier)}/balance-sheet-history?${params}`,
    '資產負債表取得失敗',
  )
}

export async function fetchPeRatio(stockIdentifier, price, options = {}) {
  const params = buildParams({
    price,
    market: options.market ?? 'all',
  })
  return fetchJson(
    `${BASE_URL}/stocks/${encodeURIComponent(stockIdentifier)}/pe-ratio?${params}`,
    '本益比取得失敗',
  )
}

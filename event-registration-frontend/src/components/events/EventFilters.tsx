import { useState, useEffect } from 'react'
import type { EventListParams } from '../../types'

interface EventFiltersProps {
  filters: EventListParams
  onChange: (filters: EventListParams) => void
}

export default function EventFilters({ filters, onChange }: EventFiltersProps) {
  const [search, setSearch] = useState(filters.search || '')

  useEffect(() => {
    const timer = setTimeout(() => {
      if (search !== (filters.search || '')) {
        onChange({ ...filters, search: search || undefined, page: 1 })
      }
    }, 300)
    return () => clearTimeout(timer)
  }, [search])

  useEffect(() => {
    setSearch(filters.search || '')
  }, [filters.search])

  return (
    <div className="flex flex-col sm:flex-row gap-3">
      <div className="relative flex-1">
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none"
          fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
        </svg>
        <input
          type="search"
          placeholder="Search events..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-lg border border-gray-300 pl-10 pr-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition-colors"
        />
      </div>

      <input
        type="date"
        value={filters.dateFrom || ''}
        onChange={(e) => onChange({ ...filters, dateFrom: e.target.value || undefined, page: 1 })}
        className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition-colors"
        aria-label="From date"
      />

      <input
        type="date"
        value={filters.dateTo || ''}
        onChange={(e) => onChange({ ...filters, dateTo: e.target.value || undefined, page: 1 })}
        className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition-colors"
        aria-label="To date"
      />

      <select
        value={`${filters.sortBy || 'date'}-${filters.sortOrder || 'asc'}`}
        onChange={(e) => {
          const [sortBy, sortOrder] = e.target.value.split('-') as [string, 'asc' | 'desc']
          onChange({ ...filters, sortBy: sortBy as any, sortOrder, page: 1 })
        }}
        className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 transition-colors"
        aria-label="Sort by"
      >
        <option value="date-asc">Date ↑</option>
        <option value="date-desc">Date ↓</option>
        <option value="title-asc">Title A-Z</option>
      </select>
    </div>
  )
}

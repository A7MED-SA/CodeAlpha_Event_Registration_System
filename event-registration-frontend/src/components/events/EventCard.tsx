import { Link } from 'react-router-dom'
import type { Event } from '../../types'
import Card from '../ui/Card'
import Badge from '../ui/Badge'
import { formatEventDate } from '../../utils/formatDate'

interface EventCardProps {
  event: Event
}

export default function EventCard({ event }: EventCardProps) {
  const utilization = event.registrationsCount
    ? Math.round((event.registrationsCount / event.capacity) * 100)
    : 0

  return (
    <Card hoverable padding="md" className="flex flex-col gap-3">
      <div className="flex justify-between items-start gap-2">
        <h3 className="font-semibold text-lg text-gray-900 line-clamp-2">{event.title}</h3>
        <Badge variant={utilization >= 90 ? 'warning' : 'success'} size="sm" className="shrink-0">
          {utilization}% full
        </Badge>
      </div>

      <div className="text-gray-500 text-sm space-y-1">
        <p className="flex items-center gap-1.5">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
          </svg>
          {formatEventDate(event.date)}
        </p>
        <p className="flex items-center gap-1.5">
          <svg className="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
          </svg>
          {event.location}
        </p>
      </div>

      <div className="space-y-1">
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
          <div
            className="bg-primary-500 rounded-full h-2 transition-all duration-300"
            style={{ width: `${Math.min(utilization, 100)}%` }}
          />
        </div>
        <p className="text-sm text-gray-500">
          {event.registrationsCount ?? 0} / {event.capacity} registered
        </p>
      </div>

      <Link
        to={`/events/${event.id}`}
        className="text-primary-600 hover:text-primary-700 font-medium text-sm mt-auto inline-flex items-center gap-1"
      >
        View Details
        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
        </svg>
      </Link>
    </Card>
  )
}

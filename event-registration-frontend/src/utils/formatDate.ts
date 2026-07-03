import { format, formatDistanceToNow } from 'date-fns'

export function formatEventDate(date: string) {
  return format(new Date(date), 'MMM d, yyyy · h:mm a')
}

export function formatRelative(date: string) {
  return formatDistanceToNow(new Date(date), { addSuffix: true })
}

import { useParams, useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { format } from 'date-fns'
import { useEvent } from '../../hooks/useEvents'
import { useAuth } from '../../hooks/useAuth'
import { updateEvent } from '../../api/events'
import type { CreateEventInput } from '../../schemas/event.schema'
import EventForm from '../../components/events/EventForm'
import Spinner from '../../components/ui/Spinner'
import Button from '../../components/ui/Button'

export default function EditEventPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const { data: event, isLoading, isError } = useEvent(id!)

  const mutation = useMutation({
    mutationFn: (data: CreateEventInput) => updateEvent(id!, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      navigate('/organizer/events')
    },
  })

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    )
  }

  if (isError || !event) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <h2 className="text-lg font-medium text-gray-900">Event not found</h2>
        <p className="text-sm text-gray-500 mt-1">This event may have been deleted.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('/organizer/events')}>
          Back to My Events
        </Button>
      </div>
    )
  }

  if (user?.role !== 'ADMIN' && event.organizer?.id !== user?.id) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <h2 className="text-lg font-medium text-gray-900">Access Denied</h2>
        <p className="text-sm text-gray-500 mt-1">You are not the organizer of this event.</p>
        <Button variant="outline" size="sm" className="mt-4" onClick={() => navigate('/organizer/events')}>
          Back to My Events
        </Button>
      </div>
    )
  }

  return (
    <div>
      <nav className="text-sm text-gray-500 mb-4">
        <button onClick={() => navigate('/organizer/events')} className="hover:text-primary-600 transition-colors">
          My Events
        </button>
        <span className="mx-2">&rsaquo;</span>
        <span className="text-gray-900">Edit Event</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Edit Event</h1>

      <EventForm
        mode="edit"
        defaultValues={{
          title: event.title,
          description: event.description,
          date: format(new Date(event.date), "yyyy-MM-dd'T'HH:mm"),
          location: event.location,
          capacity: event.capacity,
        }}
        onSubmit={(data) => mutation.mutate(data)}
        isSubmitting={mutation.isPending}
      />
    </div>
  )
}

import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { createEvent } from '../../api/events'
import type { CreateEventInput } from '../../schemas/event.schema'
import EventForm from '../../components/events/EventForm'

export default function CreateEventPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (data: CreateEventInput) => createEvent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events'] })
      navigate('/organizer/events')
    },
  })

  return (
    <div>
      <nav className="text-sm text-gray-500 mb-4">
        <button onClick={() => navigate('/organizer/events')} className="hover:text-primary-600 transition-colors">
          My Events
        </button>
        <span className="mx-2">&rsaquo;</span>
        <span className="text-gray-900">Create Event</span>
      </nav>

      <h1 className="text-2xl font-bold text-gray-900 mb-6">Create Event</h1>

      <EventForm
        mode="create"
        onSubmit={(data) => mutation.mutate(data)}
        isSubmitting={mutation.isPending}
      />
    </div>
  )
}

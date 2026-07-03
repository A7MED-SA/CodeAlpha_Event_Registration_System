import { useForm, type SubmitHandler } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from 'react-router-dom'
import { createEventSchema, type CreateEventInput } from '../../schemas/event.schema'
import Input from '../ui/Input'
import Button from '../ui/Button'

interface EventFormProps {
  mode: 'create' | 'edit'
  defaultValues?: CreateEventInput
  onSubmit: (data: CreateEventInput) => void
  isSubmitting: boolean
}

export default function EventForm({ mode, defaultValues, onSubmit, isSubmitting }: EventFormProps) {
  const navigate = useNavigate()
  const form = useForm<CreateEventInput>({
    resolver: zodResolver(createEventSchema) as any,
    defaultValues: defaultValues ?? {
      title: '', description: '', date: '', location: '', capacity: undefined,
    },
  })

  const handleSubmit: SubmitHandler<CreateEventInput> = (data) => onSubmit(data)

  return (
    <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6 max-w-2xl">
      <Input
        label="Event Title"
        placeholder="Enter event title"
        error={form.formState.errors.title?.message}
        {...form.register('title')}
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
        <textarea
          className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm transition-colors focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 min-h-[120px]"
          placeholder="Describe your event..."
          {...form.register('description')}
        />
        {form.formState.errors.description && (
          <p className="text-sm text-red-600 mt-1">{form.formState.errors.description.message}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Input
          label="Date & Time"
          type="datetime-local"
          error={form.formState.errors.date?.message}
          {...form.register('date')}
        />
        <Input
          label="Location"
          placeholder="Event venue"
          error={form.formState.errors.location?.message}
          {...form.register('location')}
        />
      </div>

      <Input
        label="Capacity"
        type="number"
        placeholder="Number of spots"
        error={form.formState.errors.capacity?.message}
        {...form.register('capacity', { valueAsNumber: true })}
      />

      <div className="flex gap-3 pt-4">
        <Button type="button" variant="outline" onClick={() => navigate('/organizer/events')}>
          Cancel
        </Button>
        <Button type="submit" loading={isSubmitting}>
          {mode === 'create' ? 'Create Event' : 'Save Changes'}
        </Button>
      </div>
    </form>
  )
}

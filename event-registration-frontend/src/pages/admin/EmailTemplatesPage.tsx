import { useState, useEffect, useCallback, useRef } from 'react'
import { useForm } from 'react-hook-form'
import {
  useEmailTemplates,
  useCreateEmailTemplate,
  useUpdateEmailTemplate,
  useDeleteEmailTemplate,
} from '../../hooks/useNotifications'
import type { EmailTemplate } from '../../types'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Input from '../../components/ui/Input'
import Modal from '../../components/ui/Modal'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import { formatRelative } from '../../utils/formatDate'

const AVAILABLE_VARIABLES = [
  'user_name', 'event_title', 'event_date', 'event_location', 'registration_id', 'cancel_link',
]

const SAMPLE_DATA: Record<string, string> = {
  user_name: 'John Doe',
  event_title: 'Tech Conference 2026',
  event_date: 'Aug 15, 2026 at 9:00 AM',
  event_location: 'Convention Center, NY',
  registration_id: 'REG-123456',
  cancel_link: 'https://example.com/cancel/123',
}

function getPreview(text: string): string {
  return text.replace(/\{\{(\w+)\}\}/g, (_, key: string) => SAMPLE_DATA[key] || `{{${key}}}`)
}

interface TemplateFormData {
  name: string
  subject: string
  body: string
}

function TemplateEditorModal({
  open,
  onClose,
  template,
  onSave,
  onDelete,
  isSaving,
  isDeleting,
}: {
  open: boolean
  onClose: () => void
  template?: EmailTemplate | null
  onSave: (data: TemplateFormData) => void
  onDelete?: () => void
  isSaving: boolean
  isDeleting: boolean
}) {
  const [preview, setPreview] = useState(false)
  const subjectRef = useRef<HTMLTextAreaElement | null>(null)
  const bodyRef = useRef<HTMLTextAreaElement | null>(null)

  const { register, handleSubmit, setValue, getValues, watch, formState: { errors } } = useForm<TemplateFormData>({
    defaultValues: {
      name: template?.name || '',
      subject: template?.subject || '',
      body: template?.body || '',
    },
  })

  const bodyRegister = register('body', { required: 'Body is required' })

  useEffect(() => {
    if (open && template) {
      setValue('name', template.name)
      setValue('subject', template.subject)
      setValue('body', template.body)
    } else if (open && !template) {
      setValue('name', '')
      setValue('subject', '')
      setValue('body', '')
    }
  }, [open, template, setValue])

  const insertVariable = useCallback((field: 'subject' | 'body', variable: string) => {
    const ref = field === 'subject' ? subjectRef : bodyRef
    const textarea = ref.current
    if (!textarea) {
      const currentValue = getValues(field) || ''
      setValue(field, `${currentValue}{{${variable}}}`)
      return
    }
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const currentValue = getValues(field) || ''
    const newValue = currentValue.substring(0, start) + `{{${variable}}}` + currentValue.substring(end)
    setValue(field, newValue)
    setTimeout(() => {
      textarea.focus()
      const cursorPos = start + `{{${variable}}}`.length
      textarea.setSelectionRange(cursorPos, cursorPos)
    }, 0)
  }, [getValues, setValue])

  const watchedSubject = watch('subject')
  const watchedBody = watch('body')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={template ? `Edit Template: ${template.name}` : 'Create Template'}
      size="lg"
      footer={
        <>
          {template && onDelete && (
            <Button
              variant="danger"
              size="sm"
              onClick={onDelete}
              loading={isDeleting}
              className="mr-auto"
            >
              Delete
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit(onSave)} loading={isSaving}>Save</Button>
        </>
      }
    >
      <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
        <Input
          label="Template Name"
          placeholder="e.g. registration_confirmation"
          error={errors.name?.message}
          {...register('name', { required: 'Name is required' })}
        />

        <Input
          label="Subject"
          placeholder="Registration Confirmed: {{event_title}}"
          error={errors.subject?.message}
          {...register('subject', { required: 'Subject is required' })}
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Body</label>
          <textarea
            className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm transition-colors focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500 font-mono min-h-[200px]"
            placeholder="Hello {{user_name}},..."
            rows={10}
            name={bodyRegister.name}
            onChange={bodyRegister.onChange}
            onBlur={bodyRegister.onBlur}
            ref={(e) => { bodyRef.current = e; bodyRegister.ref(e) }}
          />
          {errors.body && <p className="text-sm text-red-600 mt-1">{errors.body.message}</p>}
        </div>

        <div>
          <p className="text-sm font-medium text-gray-700 mb-2">Available Variables</p>
          <div className="flex flex-wrap gap-2">
            {AVAILABLE_VARIABLES.map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => insertVariable('body', v)}
                className="inline-flex items-center px-2.5 py-1 rounded-md bg-gray-100 text-xs font-mono text-gray-700 hover:bg-primary-50 hover:text-primary-700 hover:ring-1 hover:ring-primary-300 transition-colors"
              >
                {`{{${v}}}`}
              </button>
            ))}
          </div>
        </div>

        <div>
          <button
            type="button"
            onClick={() => setPreview(!preview)}
            className="inline-flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-700 font-medium transition-colors"
          >
            <svg className={`w-4 h-4 transition-transform ${preview ? 'rotate-90' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
            </svg>
            Preview
          </button>

          {preview && (
            <Card padding="md" className="mt-2 bg-gray-50 border-dashed">
              <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-2">Preview</p>
              <p className="text-sm font-medium text-gray-900">Subject: {getPreview(watchedSubject)}</p>
              <div className="mt-2 text-sm text-gray-700 whitespace-pre-wrap font-mono bg-white rounded p-3 border border-gray-200">
                {getPreview(watchedBody)}
              </div>
            </Card>
          )}
        </div>
      </div>
    </Modal>
  )
}

export default function EmailTemplatesPage() {
  const { data: templates, isLoading, isError, error, refetch } = useEmailTemplates()
  const createMutation = useCreateEmailTemplate()
  const updateMutation = useUpdateEmailTemplate()
  const deleteMutation = useDeleteEmailTemplate()

  const [editorOpen, setEditorOpen] = useState(false)
  const [editingTemplate, setEditingTemplate] = useState<EmailTemplate | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<EmailTemplate | null>(null)

  const openCreate = () => {
    setEditingTemplate(null)
    setEditorOpen(true)
  }

  const openEdit = (template: EmailTemplate) => {
    setEditingTemplate(template)
    setEditorOpen(true)
  }

  const handleSave = (data: TemplateFormData) => {
    const variables = (data.body.match(/\{\{(\w+)\}\}/g) || [])
      .map((v: string) => v.replace(/[{}]/g, ''))

    if (editingTemplate) {
      updateMutation.mutate(
        { id: editingTemplate.id, data: { ...data, variables } },
        { onSuccess: () => setEditorOpen(false) },
      )
    } else {
      createMutation.mutate(
        { ...data, variables },
        { onSuccess: () => setEditorOpen(false) },
      )
    }
  }

  const handleDelete = () => {
    if (!confirmDelete) return
    deleteMutation.mutate(confirmDelete.id, {
      onSuccess: () => {
        setConfirmDelete(null)
        setEditorOpen(false)
        setEditingTemplate(null)
      },
    })
  }

  const isSaving = createMutation.isPending || updateMutation.isPending

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Email Templates</h1>
          <p className="text-sm text-gray-500 mt-1">Customize automated email notifications</p>
        </div>
        <Button onClick={openCreate}>
          Create Template
        </Button>
      </div>

      {isLoading && (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      )}

      {isError && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="rounded-full bg-red-100 p-3 mb-4">
            <svg className="w-6 h-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900">Failed to load templates</h3>
          <p className="text-sm text-gray-500 mt-1">{(error as any)?.message || 'Something went wrong.'}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      )}

      {!isLoading && !isError && templates && templates.length === 0 && (
        <EmptyState
          title="No templates yet"
          description="Create your first email template to customize notifications"
          action={{ label: 'Create Template', onClick: openCreate }}
        />
      )}

      {!isLoading && !isError && templates && templates.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {templates.map((template) => (
            <Card key={template.id} padding="md" hoverable onClick={() => openEdit(template)}>
              <div className="flex items-start justify-between gap-2">
                <Badge variant="info" size="sm">{template.name}</Badge>
                <span className="text-xs text-gray-400 shrink-0">{formatRelative(template.updatedAt)}</span>
              </div>

              <p className="text-sm text-gray-600 mt-3 font-mono truncate">{template.subject}</p>

              {template.variables.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-3">
                  {template.variables.map((v) => (
                    <span key={v} className="inline-flex items-center px-1.5 py-0.5 rounded bg-gray-100 text-xs font-mono text-gray-600">
                      {`{{${v}}}`}
                    </span>
                  ))}
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      <TemplateEditorModal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        template={editingTemplate}
        onSave={handleSave}
        onDelete={editingTemplate ? () => setConfirmDelete(editingTemplate) : undefined}
        isSaving={isSaving}
        isDeleting={deleteMutation.isPending}
      />

      <Modal
        open={!!confirmDelete}
        onClose={() => setConfirmDelete(null)}
        title="Delete Template"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={deleteMutation.isPending}
              onClick={handleDelete}
            >
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          Are you sure you want to delete the template{' '}
          <strong>{confirmDelete?.name}</strong>? This action cannot be undone.
        </p>
      </Modal>
    </div>
  )
}

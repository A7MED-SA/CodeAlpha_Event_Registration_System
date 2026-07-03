import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useAuth } from '../../hooks/useAuth'
import { updateProfile } from '../../api/auth'
import { format } from 'date-fns'
import Card from '../../components/ui/Card'
import Input from '../../components/ui/Input'
import Button from '../../components/ui/Button'
import Badge from '../../components/ui/Badge'

export default function ProfilePage() {
  const { user, updateUser } = useAuth()

  const [name, setName] = useState(user?.name || '')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [formError, setFormError] = useState<string | null>(null)

  const mutation = useMutation({
    mutationFn: (data: { name?: string; password?: string }) => updateProfile(data),
    onSuccess: (updatedUser) => {
      updateUser(updatedUser)
      setSuccessMessage('Profile updated successfully')
      setPassword('')
      setConfirmPassword('')
      setTimeout(() => setSuccessMessage(''), 3000)
    },
    onError: (error: any) => {
      const message = error.response?.data?.error?.message || error.response?.data?.message || 'Failed to update profile'
      setFormError(message)
    },
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    setFormError(null)
    setSuccessMessage('')

    if (password && password !== confirmPassword) {
      setFormError('Passwords do not match')
      return
    }

    const data: { name?: string; password?: string } = { name }
    if (password) data.password = password

    mutation.mutate(data)
  }

  if (!user) return null

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Profile</h1>
        <p className="text-sm text-gray-500 mt-1">Manage your account information</p>
      </div>

      <Card padding="lg" className="space-y-4">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-2xl font-bold shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{user.name}</h2>
            <p className="text-sm text-gray-500">{user.email}</p>
            <div className="mt-1">
              <Badge variant="info" size="sm">{user.role}</Badge>
            </div>
          </div>
        </div>
        <p className="text-sm text-gray-400">
          Member since {format(new Date(user.createdAt), 'MMMM yyyy')}
        </p>
      </Card>

      <Card padding="lg">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Edit Profile</h2>

        {successMessage && (
          <div
            role="status"
            className="mb-4 rounded-lg bg-green-50 border border-green-200 px-4 py-3 text-sm text-green-700"
          >
            {successMessage}
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            id="name"
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={mutation.isPending}
          />

          <Input
            id="email"
            label="Email"
            value={user.email}
            disabled
            helperText="Email cannot be changed"
          />

          <Input
            id="password"
            label="New Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={mutation.isPending}
            placeholder="Leave blank to keep current"
            helperText="Leave blank to keep current password"
          />

          <Input
            id="confirmPassword"
            label="Confirm New Password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            disabled={mutation.isPending}
            placeholder="Repeat new password"
          />

          <Button type="submit" loading={mutation.isPending}>
            {mutation.isPending ? 'Saving...' : 'Save Changes'}
          </Button>
        </form>
      </Card>
    </div>
  )
}

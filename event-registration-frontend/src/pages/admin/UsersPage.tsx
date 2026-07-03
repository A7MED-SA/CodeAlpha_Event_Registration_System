import { useState } from 'react'
import { useUsers, useUpdateUserRole } from '../../hooks/useUsers'
import { useAuth } from '../../hooks/useAuth'
import type { User } from '../../types'
import Card from '../../components/ui/Card'
import Badge from '../../components/ui/Badge'
import Button from '../../components/ui/Button'
import Modal from '../../components/ui/Modal'
import Spinner from '../../components/ui/Spinner'
import EmptyState from '../../components/ui/EmptyState'
import Pagination from '../../components/ui/Pagination'
import { formatRelative } from '../../utils/formatDate'
import { PAGINATION } from '../../utils/constants'

const ROLE_OPTIONS = ['ATTENDEE', 'ORGANIZER', 'ADMIN'] as const

const ROLE_BADGE: Record<string, 'info' | 'success' | 'warning'> = {
  ATTENDEE: 'info',
  ORGANIZER: 'success',
  ADMIN: 'warning',
}

export default function UsersPage() {
  const { user: currentUser } = useAuth()
  const [page, setPage] = useState<number>(PAGINATION.DEFAULT_PAGE)
  const [roleFilter, setRoleFilter] = useState<string | undefined>()
  const { data, isLoading, isError, error, refetch } = useUsers({ page, limit: PAGINATION.DEFAULT_LIMIT, role: roleFilter })

  const [changingUser, setChangingUser] = useState<User | null>(null)
  const [selectedRole, setSelectedRole] = useState<string>('')
  const updateRoleMutation = useUpdateUserRole()

  const openRoleChange = (user: User) => {
    setChangingUser(user)
    setSelectedRole(user.role)
  }

  const handleRoleChange = () => {
    if (!changingUser || !selectedRole || selectedRole === changingUser.role) return
    updateRoleMutation.mutate(
      { id: changingUser.id, role: selectedRole },
      { onSuccess: () => setChangingUser(null) },
    )
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-sm text-gray-500 mt-1">Manage user roles and permissions</p>
        </div>
        <div className="flex items-center gap-3">
          <select
            value={roleFilter || ''}
            onChange={(e) => { setRoleFilter(e.target.value || undefined); setPage(1) }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
          >
            <option value="">All Roles</option>
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Refresh
          </Button>
        </div>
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
          <h3 className="text-lg font-medium text-gray-900">Failed to load users</h3>
          <p className="text-sm text-gray-500 mt-1">{(error as any)?.message || 'Something went wrong.'}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      )}

      {!isLoading && !isError && data && data.data.length === 0 && (
        <EmptyState
          title="No users found"
          description={roleFilter ? `No users with role ${roleFilter}` : 'No users registered yet'}
        />
      )}

      {!isLoading && !isError && data && data.data.length > 0 && (
        <>
          <Card padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Name</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Joined</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {data.data.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50 even:bg-gray-50/50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-xs font-medium">
                            {user.name.charAt(0).toUpperCase()}
                          </span>
                          {user.name}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-600 whitespace-nowrap">{user.email}</td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge variant={ROLE_BADGE[user.role] || 'neutral'} size="sm">
                          {user.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-500 whitespace-nowrap">{formatRelative(user.createdAt)}</td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {currentUser?.id !== user.id ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openRoleChange(user)}
                          >
                            Change Role
                          </Button>
                        ) : (
                          <span className="text-xs text-gray-400 italic">current user</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <div className="mt-4">
            <Pagination
              page={data.meta.page}
              totalPages={data.meta.totalPages}
              onPageChange={setPage}
            />
          </div>
        </>
      )}

      <Modal
        open={!!changingUser}
        onClose={() => setChangingUser(null)}
        title={`Change Role — ${changingUser?.name || ''}`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setChangingUser(null)}>Cancel</Button>
            <Button
              onClick={handleRoleChange}
              loading={updateRoleMutation.isPending}
              disabled={selectedRole === changingUser?.role}
            >
              Save
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="text-sm text-gray-500 mb-1">Current role</p>
            <Badge variant={changingUser ? ROLE_BADGE[changingUser.role] || 'neutral' : 'neutral'} size="md">
              {changingUser?.role}
            </Badge>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">New role</label>
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="block w-full rounded-lg border border-gray-300 px-3 py-2 text-sm shadow-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
            >
              {ROLE_OPTIONS.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
          </div>

          {updateRoleMutation.isError && (
            <p className="text-sm text-red-600">
              {(updateRoleMutation.error as any)?.response?.data?.error?.message || (updateRoleMutation.error as any)?.message || 'Failed to update role'}
            </p>
          )}
        </div>
      </Modal>
    </div>
  )
}

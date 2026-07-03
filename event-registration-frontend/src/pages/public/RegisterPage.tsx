import { useMemo } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { registerSchema, type RegisterInput } from '../../schemas/auth.schema'
import AuthForm from '../../components/auth/AuthForm'
import { cn } from '../../utils/cn'

function getStrength(password: string): { label: string; color: string; width: string } {
  if (!password) return { label: '', color: '', width: '0%' }
  let score = 0
  if (password.length >= 8) score++
  if (/[A-Z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++

  const levels = [
    { label: 'Weak', color: 'bg-red-500', width: '25%' },
    { label: 'Fair', color: 'bg-orange-500', width: '50%' },
    { label: 'Good', color: 'bg-yellow-500', width: '75%' },
    { label: 'Strong', color: 'bg-green-500', width: '100%' },
  ]
  return levels[score - 1] || levels[0]
}

export default function RegisterPage() {
  const { register: registerUser } = useAuth()
  const navigate = useNavigate()

  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '', confirmPassword: '' },
  })

  const password = form.watch('password')

  const strength = useMemo(() => getStrength(password), [password])

  const mutation = useMutation({
    mutationFn: (data: RegisterInput) =>
      registerUser({ name: data.name, email: data.email, password: data.password }),
    onSuccess: () => navigate('/dashboard', { replace: true }),
    onError: (error: any) => {
      const message =
        error.response?.data?.error?.message || error.response?.data?.message || 'Registration failed. Please try again.'
      form.setError('root', { message })
    },
  })

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm mx-auto">
        <AuthForm
          mode="register"
          form={form}
          onSubmit={(data) => mutation.mutate(data as RegisterInput)}
          serverError={form.formState.errors.root?.message}
          isSubmitting={mutation.isPending}
        />

        {password && (
          <div className="mt-4 max-w-sm mx-auto">
            <div className="h-1.5 w-full bg-gray-200 rounded-full overflow-hidden">
              <div
                className={cn('h-full rounded-full transition-all duration-300', strength.color)}
                style={{ width: strength.width }}
              />
            </div>
            {strength.label && (
              <p className="text-xs text-gray-500 mt-1">{strength.label} password</p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

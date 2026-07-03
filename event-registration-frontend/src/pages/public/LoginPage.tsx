import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { loginSchema, type LoginInput } from '../../schemas/auth.schema'
import AuthForm from '../../components/auth/AuthForm'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard'

  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  })

  const mutation = useMutation({
    mutationFn: (data: LoginInput) => login(data.email, data.password),
    onSuccess: () => navigate(from, { replace: true }),
    onError: (error: any) => {
      const message =
        error.response?.data?.error?.message || error.response?.data?.message || 'Login failed. Please try again.'
      form.setError('root', { message })
    },
  })

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-12">
      <AuthForm
        mode="login"
        form={form}
        onSubmit={(data) => mutation.mutate(data as LoginInput)}
        serverError={form.formState.errors.root?.message}
        isSubmitting={mutation.isPending}
      />
    </div>
  )
}

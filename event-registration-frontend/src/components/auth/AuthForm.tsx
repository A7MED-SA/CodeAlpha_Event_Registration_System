import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { Link } from 'react-router-dom'
import Input from '../ui/Input'
import Button from '../ui/Button'

interface AuthFormProps<T extends FieldValues> {
  mode: 'login' | 'register'
  form: UseFormReturn<T>
  onSubmit: (data: T) => void
  serverError?: string
  isSubmitting: boolean
}

export default function AuthForm<T extends FieldValues>({ mode, form, onSubmit, serverError, isSubmitting }: AuthFormProps<T>) {
  const {
    register,
    formState: { errors },
    handleSubmit,
  } = form as any

  const isLogin = mode === 'login'

  return (
    <div className="w-full max-w-sm mx-auto">
      <div className="text-center mb-8">
        <Link to="/" className="text-2xl font-extrabold text-primary-600 tracking-tight">
          EventHub
        </Link>
        <h1 className="text-xl font-bold text-gray-900 mt-4">
          {isLogin ? 'Welcome back' : 'Create Account'}
        </h1>
        <p className="text-sm text-gray-500 mt-1">
          {isLogin ? 'Sign in to your account' : 'Get started with your free account'}
        </p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        {!isLogin && (
          <Input
            id="name"
            label="Full Name"
            placeholder="Your full name"
            error={errors.name?.message}
            disabled={isSubmitting}
            {...register('name')}
          />
        )}

        <Input
          id="email"
          label="Email"
          type="email"
          placeholder="you@example.com"
          error={errors.email?.message}
          disabled={isSubmitting}
          {...register('email')}
        />

        <Input
          id="password"
          label="Password"
          type="password"
          placeholder={isLogin ? 'Enter your password' : 'At least 8 characters'}
          error={errors.password?.message}
          disabled={isSubmitting}
          {...register('password')}
        />

        {!isLogin && (
          <Input
            id="confirmPassword"
            label="Confirm Password"
            type="password"
            placeholder="Repeat your password"
            error={errors.confirmPassword?.message}
            disabled={isSubmitting}
            {...register('confirmPassword')}
          />
        )}

        <Button type="submit" loading={isSubmitting} className="w-full">
          {isLogin ? 'Sign In' : 'Create Account'}
        </Button>
      </form>

      <p className="text-center text-sm text-gray-500 mt-6">
        {isLogin ? (
          <>
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-semibold text-primary-600 hover:text-primary-700">
              Register
            </Link>
          </>
        ) : (
          <>
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-primary-600 hover:text-primary-700">
              Sign In
            </Link>
          </>
        )}
      </p>
    </div>
  )
}

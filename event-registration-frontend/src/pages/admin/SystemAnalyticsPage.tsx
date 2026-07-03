import { useSystemAnalytics } from '../../hooks/useAnalytics'
import { formatEventDate } from '../../utils/formatDate'
import Spinner from '../../components/ui/Spinner'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'

interface KPICardProps {
  title: string
  value: string | number
  icon: React.ReactNode
  color?: 'primary' | 'success' | 'warning' | 'danger'
  children?: React.ReactNode
}

function KPICard({ title, value, icon, color = 'primary', children }: KPICardProps) {
  const colorClasses = {
    primary: 'text-primary-600 bg-primary-50',
    success: 'text-green-600 bg-green-50',
    warning: 'text-yellow-600 bg-yellow-50',
    danger: 'text-red-600 bg-red-50',
  }

  return (
    <Card padding="md">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="text-3xl font-bold mt-1 text-gray-900">{value}</p>
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
      {children && <div className="mt-3">{children}</div>}
    </Card>
  )
}

export default function SystemAnalyticsPage() {
  const { data, isLoading, isError, error, refetch, isRefetching, dataUpdatedAt } = useSystemAnalytics()

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">System Overview</h1>
          <p className="text-sm text-gray-500 mt-1">
            {dataUpdatedAt
              ? `Last updated: ${formatEventDate(new Date(dataUpdatedAt).toISOString())}`
              : 'Loading...'}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} loading={isRefetching}>
          Refresh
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
          <h3 className="text-lg font-medium text-gray-900">Failed to load system analytics</h3>
          <p className="text-sm text-gray-500 mt-1">{(error as any)?.message || 'Something went wrong.'}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      )}

      {data && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <KPICard
              title="Total Users"
              value={data.total_users.toLocaleString()}
              color="primary"
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                </svg>
              }
            >
              <p className="text-sm text-gray-500">registered users</p>
            </KPICard>

            <KPICard
              title="Total Events"
              value={data.total_events.toLocaleString()}
              color="success"
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
                </svg>
              }
            >
              <p className="text-sm text-gray-500">events created</p>
            </KPICard>

            <KPICard
              title="Total Registrations"
              value={data.total_registrations.toLocaleString()}
              color="warning"
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z" />
                </svg>
              }
            >
              <p className="text-sm text-gray-500">registrations</p>
            </KPICard>

            <KPICard
              title="Email Delivery Rate"
              value={`${data.email_stats.delivery_rate}%`}
              color={data.email_stats.delivery_rate >= 98 ? 'success' : data.email_stats.delivery_rate >= 95 ? 'warning' : 'danger'}
              icon={
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
              }
            >
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className={`rounded-full h-2 transition-all ${
                    data.email_stats.delivery_rate >= 98 ? 'bg-green-500'
                    : data.email_stats.delivery_rate >= 95 ? 'bg-yellow-500'
                    : 'bg-red-500'
                  }`}
                  style={{ width: `${data.email_stats.delivery_rate}%` }}
                />
              </div>
            </KPICard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
            <Card padding="lg">
              <h3 className="font-semibold mb-4">Monthly Registrations</h3>
              {data.registrations_trend.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={data.registrations_trend}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                    <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                    <YAxis tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#7C3AED" radius={[4, 4, 0, 0]} name="Registrations" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p className="text-center text-gray-500 py-8">No registration trend data available.</p>
              )}
            </Card>

            <Card padding="lg">
              <h3 className="font-semibold mb-4">Email Statistics</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Total Sent</span>
                  <span className="font-semibold text-gray-900">{data.email_stats.total_sent.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Total Failed</span>
                  <span className="font-semibold text-red-600">{data.email_stats.total_failed.toLocaleString()}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Delivery Rate</span>
                  <span className={`font-semibold ${
                    data.email_stats.delivery_rate >= 98 ? 'text-green-600'
                    : data.email_stats.delivery_rate >= 95 ? 'text-yellow-600'
                    : 'text-red-600'
                  }`}>
                    {data.email_stats.delivery_rate}%
                  </span>
                </div>

                <div className="pt-2">
                  <div className="flex gap-1 h-8 items-end">
                    <div
                      className="bg-green-500 rounded-t transition-all flex-1"
                      style={{ height: `${(data.email_stats.total_sent / (data.email_stats.total_sent + data.email_stats.total_failed || 1)) * 100}%` }}
                      title={`Sent: ${data.email_stats.total_sent}`}
                    />
                    <div
                      className="bg-red-500 rounded-t transition-all flex-1"
                      style={{ height: `${(data.email_stats.total_failed / (data.email_stats.total_sent + data.email_stats.total_failed || 1)) * 100}%` }}
                      title={`Failed: ${data.email_stats.total_failed}`}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-400 mt-1">
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-green-500 inline-block" /> Sent
                    </span>
                    <span className="flex items-center gap-1">
                      <span className="w-2 h-2 rounded-full bg-red-500 inline-block" /> Failed
                    </span>
                  </div>
                </div>
              </div>
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

import type { EventDashboard } from '../../types'
import Card from '../ui/Card'

interface DashboardSummaryProps {
  summary: EventDashboard['summary']
}

export default function DashboardSummary({ summary }: DashboardSummaryProps) {
  const utilizationColor = summary.utilization_percentage >= 90 ? 'text-red-600'
    : summary.utilization_percentage >= 75 ? 'text-yellow-600'
    : 'text-green-600'

  const barColor = summary.utilization_percentage >= 90 ? 'bg-red-500'
    : summary.utilization_percentage >= 75 ? 'bg-yellow-500'
    : 'bg-green-500'

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Card padding="md">
        <p className="text-gray-500 text-sm">Total Registrations</p>
        <p className="text-3xl font-bold mt-1">{summary.total_registrations}</p>
      </Card>

      <Card padding="md">
        <p className="text-gray-500 text-sm">Capacity Utilization</p>
        <p className={`text-3xl font-bold mt-1 ${utilizationColor}`}>
          {summary.utilization_percentage}%
        </p>
        <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
          <div
            className={`rounded-full h-2 transition-all ${barColor}`}
            style={{ width: `${Math.min(summary.utilization_percentage, 100)}%` }}
          />
        </div>
      </Card>

      <Card padding="md">
        <p className="text-gray-500 text-sm">Active</p>
        <p className="text-3xl font-bold mt-1 text-green-600">{summary.current_active}</p>
      </Card>

      <Card padding="md">
        <p className="text-gray-500 text-sm">Cancelled</p>
        <p className="text-3xl font-bold mt-1 text-red-600">{summary.cancelled_registrations}</p>
      </Card>
    </div>
  )
}

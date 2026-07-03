import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import type { TrendPoint } from '../../types'
import Card from '../ui/Card'

interface TrendsChartProps {
  data: TrendPoint[]
  period: 'daily' | 'weekly'
}

export default function RegistrationTrendsChart({ data, period: _period }: TrendsChartProps) {
  return (
    <Card padding="lg">
      <h3 className="font-semibold mb-4">Registration Trends</h3>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="date" tick={{ fontSize: 12 }} />
          <YAxis tick={{ fontSize: 12 }} />
          <Tooltip />
          <Line type="monotone" dataKey="registrations" stroke="#3b82f6" strokeWidth={2} dot={{ r: 4 }} name="Registrations" />
          <Line type="monotone" dataKey="cancellations" stroke="#ef4444" strokeWidth={2} dot={{ r: 4 }} name="Cancellations" />
        </LineChart>
      </ResponsiveContainer>
    </Card>
  )
}

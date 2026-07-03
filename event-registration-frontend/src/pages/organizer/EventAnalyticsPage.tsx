import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useEventDashboard, useEventTrends, useExportReport } from '../../hooks/useAnalytics'
import { downloadReport } from '../../api/analytics'
import { useEvent } from '../../hooks/useEvents'
import type { ExportPayload } from '../../types'
import Button from '../../components/ui/Button'
import Card from '../../components/ui/Card'
import DashboardSummary from '../../components/analytics/DashboardSummary'
import RegistrationTrendsChart from '../../components/analytics/RegistrationTrendsChart'
import Spinner from '../../components/ui/Spinner'
import { formatEventDate } from '../../utils/formatDate'

const PERIODS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
]

export default function EventAnalyticsPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [period, setPeriod] = useState<'daily' | 'weekly'>('daily')
  const [reportId, setReportId] = useState<string | null>(null)
  const [polling, setPolling] = useState(false)

  const { data: event } = useEvent(id!)
  const { data: dashboard, isLoading: dashLoading, isError: dashError } = useEventDashboard(id!)
  const { data: trends, isLoading: trendsLoading } = useEventTrends(id!, { period })
  const exportMutation = useExportReport(id!)

  const handleExport = useCallback(async (data: ExportPayload) => {
    const result = await exportMutation.mutateAsync(data)
    setReportId(result.report_id)
    setPolling(true)
  }, [exportMutation])

  useEffect(() => {
    if (!reportId || !polling) return
    const interval = setInterval(async () => {
      try {
        const blob = await downloadReport(reportId)
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `report-${reportId}.csv`
        a.click()
        URL.revokeObjectURL(url)
        setPolling(false)
        clearInterval(interval)
      } catch {
        // Still generating
      }
    }, 5000)
    return () => clearInterval(interval)
  }, [reportId, polling])

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <button
            onClick={() => navigate('/organizer/events')}
            className="text-sm text-primary-600 hover:text-primary-700 transition-colors mb-1 inline-block"
          >
            &larr; Back to Events
          </button>
          <h1 className="text-2xl font-bold text-gray-900">{dashboard?.event_title || event?.title || 'Analytics'}</h1>
          {dashboard && (
            <p className="text-sm text-gray-400 mt-1">Last updated: {formatEventDate(dashboard.last_updated)}</p>
          )}
        </div>
      </div>

      {dashLoading && (
        <div className="flex justify-center py-12"><Spinner size="lg" /></div>
      )}

      {dashError && (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <h2 className="text-lg font-medium text-gray-900">Failed to load analytics</h2>
          <p className="text-sm text-gray-500 mt-1">Something went wrong. Please try again.</p>
        </div>
      )}

      {dashboard && (
        <>
          <DashboardSummary summary={dashboard.summary} />

          <div className="mt-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Registration Trends</h2>
              <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
                {PERIODS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPeriod(p.id as 'daily' | 'weekly')}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                      period === p.id ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            {trendsLoading ? (
              <Card padding="lg">
                <div className="flex justify-center py-12"><Spinner size="lg" /></div>
              </Card>
            ) : trends && trends.length > 0 ? (
              <RegistrationTrendsChart data={trends} period={period} />
            ) : (
              <Card padding="lg">
                <p className="text-center text-gray-500 py-8">No trend data available yet.</p>
              </Card>
            )}
          </div>

          <div className="mt-6">
            <Card padding="lg">
              <h3 className="font-semibold mb-4">Export Reports</h3>
              <div className="flex flex-wrap gap-3">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport({ report_type: 'attendee_list', format: 'csv' })}
                  loading={exportMutation.isPending && !polling}
                >
                  Export Attendees (CSV)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport({ report_type: 'summary', format: 'csv' })}
                  loading={exportMutation.isPending && !polling}
                >
                  Export Summary (CSV)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleExport({ report_type: 'attendee_list', format: 'pdf' })}
                  loading={exportMutation.isPending && !polling}
                >
                  Export Attendees (PDF)
                </Button>
              </div>
              {polling && (
                <p className="text-sm text-gray-500 mt-3">Generating report&hellip; download will start automatically.</p>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  )
}

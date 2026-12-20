import { useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import Papa from 'papaparse'
import { Download, Send } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { StatCard } from '@/components/admin/StatCard'
import { Eye, CheckCircle2, Clock, Users } from 'lucide-react'
import { useNotice } from '@/hooks/useNotices'
import { toast } from 'sonner'
import { formatDate } from '@/lib/utils'

export function NoticeAnalyticsPage() {
  const { id } = useParams()
  const { data: notice } = useNotice(id)

  const { data: targetCount } = useQuery({
    queryKey: ['target-count', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await supabase.rpc('notice_target_audience_count', { p_notice_id: id! })
      return (data ?? 0) as number
    },
  })

  const { data: reads = [] } = useQuery({
    queryKey: ['reads', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await supabase
        .from('notice_reads')
        .select('read_at, profiles:user_id(full_name, year, department_id)')
        .eq('notice_id', id!)
      return data ?? []
    },
  })

  const { data: acks = [] } = useQuery({
    queryKey: ['acks', id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await supabase
        .from('acknowledgments')
        .select('acknowledged_at, profiles:user_id(full_name, year)')
        .eq('notice_id', id!)
      return data ?? []
    },
  })

  const readPct =
    targetCount && targetCount > 0 ? Math.round((reads.length / targetCount) * 100) : 0
  const ackPct =
    targetCount && targetCount > 0 ? Math.round((acks.length / targetCount) * 100) : 0

  const exportCsv = (rows: Record<string, unknown>[], name: string) => {
    const csv = Papa.unparse(rows)
    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    a.click()
    URL.revokeObjectURL(url)
  }

  const sendReminder = async () => {
    if (!id) return
    const { error } = await supabase.functions.invoke('send-acknowledgment-reminder', {
      body: { notice_id: id },
    })
    if (error) toast.error(error.message)
    else toast.success('Reminder dispatched')
  }

  if (!notice) return <div className="p-6">Loading…</div>

  return (
    <div className="max-w-5xl mx-auto px-4 py-6">
      <h1 className="text-xl font-bold mb-1">{notice.title}</h1>
      <p className="text-sm text-muted mb-6">
        Published {notice.published_at ? formatDate(notice.published_at) : '—'}
      </p>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <StatCard icon={Eye} value={reads.length} label="Reads" />
        <StatCard icon={Users} value={targetCount ?? '—'} label="Audience" />
        <StatCard icon={Clock} value={`${readPct}%`} label="Read rate" />
        <StatCard icon={CheckCircle2} value={`${ackPct}%`} label="Ack rate" />
      </div>

      <section className="card mb-6">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Read receipts</h2>
          <Button
            variant="secondary"
            onClick={() =>
              exportCsv(
                reads.map((r) => ({
                  read_at: r.read_at,
                  name: (r as { profiles?: { full_name?: string } }).profiles?.full_name ?? '',
                })),
                'reads.csv',
              )
            }
          >
            <Download className="size-4" /> Export
          </Button>
        </div>
        <Table
          headers={['Student', 'Read at']}
          rows={reads.map((r) => [
            (r as { profiles?: { full_name?: string } }).profiles?.full_name ?? '—',
            formatDate(r.read_at as string),
          ])}
        />
      </section>

      <section className="card">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold">Acknowledgments</h2>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={sendReminder}>
              <Send className="size-4" /> Send reminder
            </Button>
            <Button
              variant="secondary"
              onClick={() =>
                exportCsv(
                  acks.map((a) => ({
                    acknowledged_at: a.acknowledged_at,
                    name: (a as { profiles?: { full_name?: string } }).profiles?.full_name ?? '',
                  })),
                  'acks.csv',
                )
              }
            >
              <Download className="size-4" /> Export
            </Button>
          </div>
        </div>
        <Table
          headers={['Student', 'Acknowledged at']}
          rows={acks.map((a) => [
            (a as { profiles?: { full_name?: string } }).profiles?.full_name ?? '—',
            formatDate(a.acknowledged_at as string),
          ])}
        />
      </section>
    </div>
  )
}

function Table({ headers, rows }: { headers: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-bg">
          <tr className="text-left text-xs uppercase text-muted">
            {headers.map((h) => (
              <th key={h} className="p-2">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t border-line">
              {r.map((c, j) => (
                <td key={j} className="p-2">
                  {c}
                </td>
              ))}
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={headers.length} className="p-6 text-center text-muted">
                Nothing yet.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

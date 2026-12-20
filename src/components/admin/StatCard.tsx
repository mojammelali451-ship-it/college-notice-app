import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface Props {
  icon: LucideIcon
  value: number | string
  label: string
  trend?: { value: string; up: boolean }
}

export function StatCard({ icon: Icon, value, label, trend }: Props) {
  return (
    <div className="card p-4 md:p-5">
      <div className="size-9 rounded-md bg-primary-50 text-primary grid place-items-center mb-3">
        <Icon className="size-5" />
      </div>
      <div className="text-2xl font-bold">{value}</div>
      <div className="text-sm text-muted">{label}</div>
      {trend && (
        <div
          className={cn(
            'text-xs mt-1',
            trend.up ? 'text-success' : 'text-danger',
          )}
        >
          {trend.up ? '↑' : '↓'} {trend.value}
        </div>
      )}
    </div>
  )
}

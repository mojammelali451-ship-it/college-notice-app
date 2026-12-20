import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

interface Props extends HTMLAttributes<HTMLSpanElement> {
  color?: string
  bg?: string
}
export function Badge({ color, bg, className, style, ...rest }: Props) {
  return (
    <span
      className={cn('badge', className)}
      style={{ color: color, backgroundColor: bg, ...style }}
      {...rest}
    />
  )
}

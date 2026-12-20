import { Badge } from '@/components/ui/Badge'

interface Props {
  name?: string | null
  color?: string | null
  bg?: string | null
}
export function CategoryBadge({ name, color, bg }: Props) {
  if (!name) return null
  return (
    <Badge color={color ?? undefined} bg={bg ?? undefined}>
      {name}
    </Badge>
  )
}

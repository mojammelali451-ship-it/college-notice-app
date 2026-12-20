import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'

interface Props {
  value: string
  onChange: (v: string) => void
  placeholder?: string
}

export function SearchBar({ value, onChange, placeholder = 'Search notices…' }: Props) {
  const [local, setLocal] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => onChange(local), 300)
    return () => clearTimeout(id)
  }, [local, onChange])

  return (
    <div className="relative">
      <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
      <input
        className="input pl-9"
        placeholder={placeholder}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        aria-label="Search"
      />
    </div>
  )
}

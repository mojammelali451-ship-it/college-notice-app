import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/Button'

export function NotFoundPage() {
  return (
    <div className="min-h-screen grid place-items-center px-4 text-center">
      <div>
        <h1 className="text-3xl font-bold mb-2">Not found</h1>
        <p className="text-muted mb-6">That page doesn't exist.</p>
        <Link to="/">
          <Button>Go home</Button>
        </Link>
      </div>
    </div>
  )
}

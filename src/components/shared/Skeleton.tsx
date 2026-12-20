export function NoticeCardSkeleton() {
  return (
    <div className="card p-4 md:p-6">
      <div className="flex items-center gap-2 mb-3">
        <div className="skeleton h-5 w-16" />
      </div>
      <div className="skeleton h-5 w-3/4 mb-2" />
      <div className="skeleton h-4 w-full mb-1" />
      <div className="skeleton h-4 w-2/3" />
    </div>
  )
}

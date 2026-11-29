// Placeholder shown instantly while a dashboard page loads (app/stradmn/loading.tsx).
// Storefront pages deliberately have no loading.tsx: a loading boundary makes the response
// start streaming before the page renders, so a missing product or a renamed URL could only
// answer with status 200 instead of a real 404 / 308 that search engines rely on.

export function DashboardSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-100" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-300 border-t-brand-600" />
    </div>
  )
}

export default function LoadingView() {
  return (
    <div className="flex flex-col items-center justify-center gap-3 py-10">
      <div className="w-5 h-5 rounded-full border-2 border-border border-t-primary animate-spin" />
      <p className="text-xs text-muted-foreground">Summarizing…</p>
    </div>
  )
}

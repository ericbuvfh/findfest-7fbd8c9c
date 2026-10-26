/** Loading placeholders shaped like the stories row, composer and post cards. */
const FeedSkeleton = ({ withTop = true, count = 3 }: { withTop?: boolean; count?: number }) => (
  <div aria-busy="true" aria-label="Loading">
    {withTop && (
      <>
        <div className="flex gap-4 overflow-hidden px-4 pb-3 pt-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex flex-col items-center gap-1.5">
              <div className="skeleton h-[62px] w-[62px] rounded-full" />
              <div className="skeleton h-2 w-12" />
            </div>
          ))}
        </div>
        <div className="mx-3 mb-3 rounded-2xl bg-card p-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="skeleton h-9 w-9 rounded-full" />
            <div className="skeleton h-4 flex-1" />
            <div className="skeleton h-8 w-14 rounded-lg" />
          </div>
        </div>
      </>
    )}
    {Array.from({ length: count }).map((_, i) => (
      <div key={i} className="mb-3 bg-card pb-3 shadow-sm">
        <div className="flex items-center gap-2.5 px-3 py-3">
          <div className="skeleton h-10 w-10 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <div className="skeleton h-3 w-32" />
            <div className="skeleton h-2.5 w-20" />
          </div>
        </div>
        <div className="space-y-1.5 px-3 pb-3">
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-3 w-2/3" />
        </div>
        <div className="skeleton aspect-[4/3] w-full rounded-none" />
        <div className="flex gap-6 px-3 pt-3">
          <div className="skeleton h-5 w-14" />
          <div className="skeleton h-5 w-14" />
          <div className="skeleton h-5 w-14" />
        </div>
      </div>
    ))}
  </div>
);

export default FeedSkeleton;

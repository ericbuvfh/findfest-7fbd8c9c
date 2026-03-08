interface ProfileStatsProps {
  eventsCount: number;
  attendedCount: number;
  favoritesCount: number;
}

const ProfileStats = ({ eventsCount, attendedCount, favoritesCount }: ProfileStatsProps) => (
  <div className="mt-4 flex gap-2">
    {[
      { label: "Events", value: eventsCount },
      { label: "Attended", value: attendedCount },
      { label: "Favorites", value: favoritesCount },
    ].map((s) => (
      <div key={s.label} className="flex-1 rounded-xl bg-card p-3 text-center shadow-sm">
        <p className="font-display text-lg font-bold text-foreground">{s.value}</p>
        <p className="text-[10px] text-muted-foreground">{s.label}</p>
      </div>
    ))}
  </div>
);

export default ProfileStats;

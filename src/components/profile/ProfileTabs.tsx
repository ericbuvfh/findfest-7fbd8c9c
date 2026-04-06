export type ProfileTab = "my-events" | "scheduled" | "approved" | "attended" | "favorites" | "tickets";

export const tabs: { key: ProfileTab; label: string }[] = [
  { key: "my-events", label: "My Events" },
  { key: "tickets", label: "Tickets" },
  { key: "scheduled", label: "Scheduled" },
  { key: "approved", label: "Approved" },
  { key: "attended", label: "Attended" },
  { key: "favorites", label: "Favorites" },
];

interface ProfileTabsProps {
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
}

const ProfileTabs = ({ activeTab, onTabChange }: ProfileTabsProps) => (
  <div className="mt-5 flex gap-1 overflow-x-auto px-4 hide-scrollbar">
    {tabs.map((tab) => (
      <button
        key={tab.key}
        onClick={() => onTabChange(tab.key)}
        className={`whitespace-nowrap rounded-lg px-3 py-2 text-[10px] font-medium transition-colors ${
          activeTab === tab.key
            ? "bg-primary text-primary-foreground"
            : "bg-muted text-muted-foreground"
        }`}
      >
        {tab.label}
      </button>
    ))}
  </div>
);

export default ProfileTabs;

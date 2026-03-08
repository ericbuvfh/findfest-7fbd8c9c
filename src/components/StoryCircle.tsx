interface StoryCircleProps {
  image: string;
  name: string;
  onClick?: () => void;
}

const StoryCircle = ({ image, name, onClick }: StoryCircleProps) => (
  <button onClick={onClick} className="flex flex-col items-center gap-1.5 group">
    <div className="rounded-full p-[2.5px] bg-gradient-to-br from-primary via-orange-light to-secondary transition-transform group-active:scale-95">
      <div className="h-16 w-16 overflow-hidden rounded-full border-2 border-background">
        <img src={image} alt={name} className="h-full w-full rounded-full object-cover" />
      </div>
    </div>
    <span className="w-16 truncate text-center text-[10px] font-medium text-muted-foreground">
      {name}
    </span>
  </button>
);

export default StoryCircle;

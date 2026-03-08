import coastalVibes from "@/assets/event-coastal-vibes.jpg";
import beachParty from "@/assets/event-beach-party.jpg";
import summerJam from "@/assets/event-summer-jam.jpg";
import beachCleanup from "@/assets/event-beach-cleanup.jpg";

export interface Event {
  id: string;
  title: string;
  image: string;
  date: string;
  time: string;
  location: string;
  description: string;
  category: string;
  price: string;
  rsvpCount: number;
  goingCount: number;
  organizer: string;
  isLive?: boolean;
}

export const events: Event[] = [
  {
    id: "1",
    title: "Coastal Vibes Music Fest",
    image: coastalVibes,
    date: "09M / 11a / 2113",
    time: "2:00 PM",
    location: "Mombasa",
    description: "Experience the ultimate coastal music festival with amazing artists, food vendors, and beach vibes. Dance to the rhythm of the ocean waves while enjoying live performances.",
    category: "Music",
    price: "Free",
    rsvpCount: 234,
    goingCount: 189,
    organizer: "Coastal Events KE",
    isLive: true,
  },
  {
    id: "2",
    title: "Beach Party Bonanza",
    image: beachParty,
    date: "08M / 11/9 / 208",
    time: "4:00 PM",
    location: "Diani Beach",
    description: "The biggest beach party of the year! Join us for an unforgettable evening of music, dancing, and fun at Diani Beach.",
    category: "Party",
    price: "KSh 500",
    rsvpCount: 456,
    goingCount: 312,
    organizer: "Diani Events",
    isLive: true,
  },
  {
    id: "3",
    title: "Summer Jam 2025",
    image: summerJam,
    date: "15M / 12 / 2025",
    time: "12:00 PM",
    location: "Nairobi",
    description: "The hottest summer jam concert featuring top Kenyan and international artists. Get ready for an epic musical journey!",
    category: "Concert",
    price: "KSh 1000",
    rsvpCount: 789,
    goingCount: 523,
    organizer: "Jam Productions",
  },
  {
    id: "4",
    title: "Beach Clean-up",
    image: beachCleanup,
    date: "20M / 11 / 2025",
    time: "8:00 AM",
    location: "Watamu",
    description: "Join our community beach cleanup initiative. Let's protect our beautiful coastline together!",
    category: "Community",
    price: "Free",
    rsvpCount: 120,
    goingCount: 87,
    organizer: "Green Coast Initiative",
  },
];

export const categories = [
  "Music", "Party", "Concert", "Community", "Seminar", "Gaming",
  "Wedding", "Birthday", "Church", "Rap", "Open Mic", "Get-together",
  "Date Night", "Fundraising", "Baby Shower", "Sports",
];

export const stories = [
  { id: "1", name: "Coastal Vibes", image: coastalVibes },
  { id: "2", name: "Beach Party", image: beachParty },
  { id: "3", name: "Summer Jam", image: summerJam },
  { id: "4", name: "Beach Clean-up", image: beachCleanup },
];

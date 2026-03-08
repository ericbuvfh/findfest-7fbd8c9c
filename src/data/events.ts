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

const images = [coastalVibes, beachParty, summerJam, beachCleanup];

export const events: Event[] = [
  {
    id: "1",
    title: "Coastal Vibes Music Fest",
    image: coastalVibes,
    date: "Today",
    time: "2:00 PM",
    location: "Mombasa",
    description: "Experience the ultimate coastal music festival with amazing artists, food vendors, and beach vibes.",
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
    date: "Today",
    time: "4:00 PM",
    location: "Diani Beach",
    description: "The biggest beach party of the year! Join us for an unforgettable evening of music, dancing, and fun.",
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
    date: "Today",
    time: "6:00 PM",
    location: "Nairobi",
    description: "The hottest summer jam concert featuring top Kenyan and international artists.",
    category: "Concert",
    price: "KSh 1000",
    rsvpCount: 789,
    goingCount: 523,
    organizer: "Jam Productions",
    isLive: true,
  },
  {
    id: "4",
    title: "Sunset Rooftop Party",
    image: beachParty,
    date: "Today",
    time: "5:00 PM",
    location: "Westlands, Nairobi",
    description: "Watch the sunset from the best rooftop in town with live DJs and cocktails.",
    category: "Party",
    price: "KSh 800",
    rsvpCount: 345,
    goingCount: 210,
    organizer: "Rooftop Events",
    isLive: true,
  },
  {
    id: "5",
    title: "Beach Clean-up & Yoga",
    image: beachCleanup,
    date: "Tomorrow",
    time: "8:00 AM",
    location: "Watamu",
    description: "Join our community beach cleanup initiative followed by morning yoga.",
    category: "Community",
    price: "Free",
    rsvpCount: 120,
    goingCount: 87,
    organizer: "Green Coast Initiative",
  },
  {
    id: "6",
    title: "Afro House Night",
    image: coastalVibes,
    date: "Mar 10",
    time: "9:00 PM",
    location: "Kilimani, Nairobi",
    description: "A night of deep afro house beats with top DJs from across East Africa.",
    category: "Music",
    price: "KSh 1500",
    rsvpCount: 567,
    goingCount: 402,
    organizer: "Afro Beats Collective",
  },
  {
    id: "7",
    title: "Tech Meetup Nairobi",
    image: summerJam,
    date: "Mar 11",
    time: "6:00 PM",
    location: "iHub, Nairobi",
    description: "Monthly tech meetup for developers, designers and entrepreneurs.",
    category: "Seminar",
    price: "Free",
    rsvpCount: 230,
    goingCount: 178,
    organizer: "Nairobi Tech Community",
  },
  {
    id: "8",
    title: "Gospel Sunday Praise",
    image: beachCleanup,
    date: "Mar 9",
    time: "10:00 AM",
    location: "KICC, Nairobi",
    description: "A powerful gospel worship experience with renowned gospel artists.",
    category: "Church",
    price: "Free",
    rsvpCount: 890,
    goingCount: 650,
    organizer: "Praise FM",
  },
  {
    id: "9",
    title: "Gaming Tournament",
    image: summerJam,
    date: "Mar 12",
    time: "2:00 PM",
    location: "Sarit Centre, Nairobi",
    description: "Compete in FIFA, Call of Duty and Fortnite for cash prizes.",
    category: "Gaming",
    price: "KSh 300",
    rsvpCount: 410,
    goingCount: 280,
    organizer: "Kenya eSports",
  },
  {
    id: "10",
    title: "Open Mic Night",
    image: coastalVibes,
    date: "Mar 10",
    time: "7:30 PM",
    location: "K1 Klubhouse, Nairobi",
    description: "Share your poetry, comedy, or music with a live audience.",
    category: "Open Mic",
    price: "KSh 200",
    rsvpCount: 180,
    goingCount: 120,
    organizer: "Spoken Word KE",
  },
  {
    id: "11",
    title: "Nairobi Food Festival",
    image: beachParty,
    date: "Mar 13",
    time: "11:00 AM",
    location: "Uhuru Gardens, Nairobi",
    description: "Taste the best cuisines from across Kenya and beyond.",
    category: "Community",
    price: "KSh 500",
    rsvpCount: 1200,
    goingCount: 800,
    organizer: "Foodie KE",
  },
  {
    id: "12",
    title: "Rap Battle Championship",
    image: summerJam,
    date: "Mar 14",
    time: "8:00 PM",
    location: "Carnivore, Nairobi",
    description: "The biggest rap battle event in East Africa. Who will be crowned champion?",
    category: "Rap",
    price: "KSh 700",
    rsvpCount: 650,
    goingCount: 430,
    organizer: "Hip Hop Kenya",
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

// Helper functions
export const getLiveEvents = () => events.filter((e) => e.isLive);
export const getUpcomingEvents = () => events.filter((e) => !e.isLive);
export const getTrendingEvents = () =>
  [...events].sort((a, b) => b.goingCount - a.goingCount);
export const getEventsByCategory = (cats: string[]) =>
  events.filter((e) => cats.includes(e.category));

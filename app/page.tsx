import Hero from "@/components/home/Hero";
import CardList from "@/components/home/Card/CardList";
import { GoLightBulb } from "react-icons/go";
import { FaTicket } from "react-icons/fa6";
import { MdSupportAgent } from "react-icons/md";
import type { CardType } from "@/types/types";

const cardList: CardType[] = [
  {
    title: "Browse articles",
    description: "Explore How-To's and learn best practices from our knowledge base",
    icon: <GoLightBulb size={32} className="text-celtic-blue" />,
    path: "/faqs",
  },
  {
    title: "View all tickets",
    description: "Track all your ticket's progress and your interaction with the support team",
    icon: <FaTicket size={32} className="text-celtic-blue" />,
    path: "/my-tickets",
  },
  {
    title: "Submit a ticket",
    description: "Describe your issue by filling out the support ticket form",
    icon: <MdSupportAgent size={32} className="text-celtic-blue" />,
    path: "/submit-ticket",
  },
];

export default function Home() {
  return (
    <main className="w-full h-auto">
      <Hero />
      <CardList cards={cardList} />
    </main>
  );
}

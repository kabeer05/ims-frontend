import Card from "@/components/home/Card/Card";
import type { CardType } from "@/types/types";
import Link from "next/link";

export default function CardList({ cards }: { cards: CardType[] }) {
  return (
    <div className="w-full h-auto flex flex-col lg:flex-row items-center justify-evenly">
      {cards.map((card, idx) => {
        return (
          <Link key={idx} href={card.path}>
            <Card card={card} />
          </Link>
        );
      })}
    </div>
  );
}

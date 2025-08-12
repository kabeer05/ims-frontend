import type { CardType } from "@/types/types";

export default function Card({ card }: { card: CardType }) {
  return (
    <div className="lg:w-[400px] md:w-[500px] w-[300px] h-[130px] mb-5 bg-white rounded-lg shadow-2xl relative bottom-10 lg:bottom-16 p-6 flex">
      {/* Logo */}
      <div className="lg:w-1/6 w-1/4 h-full flex justify-start md:justify-center lg:justify-start items-center">
        {card.icon}
      </div>
      <div>
        <p className="text-[12px] font-bold mb-1">{card.title}</p>
        <p className="text-[12px] text-gray-600">{card.description}</p>
      </div>
    </div>
  );
}

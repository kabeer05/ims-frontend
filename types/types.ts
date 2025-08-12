export type CardType = {
  title: string;
  description: string;
  icon: React.ReactNode;
  path: string;
};

export type LinkType = {
  label: string;
  path: string;
};

export type FAQ = {
  id: number;
  question: string;
  answer: string;
  category: {
    id: number;
    name: string;
  };
};

export type AdminFAQ = {
  id: number;
  question: string;
  answer: string;
  category_id: number;
};

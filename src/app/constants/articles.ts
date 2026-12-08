// Writing / Notes section articles — edit copy and hrefs here.

export interface Article {
  category: string;
  title: string;
  description: string;
  date: string;
  isoDate: string;
  href: string;
  image: string;
  alt: string;
}

export const ARTICLES: Article[] = [
  {
    category: "PRODUCT BUILDING",
    title: "Building Orka beyond the idea",
    description:
      "What it takes to turn a useful concept into a product people can actually use.",
    date: "Dec 2026",
    isoDate: "2026-12",
    href: "https://dev.to/janvibuilds",
    image: "/articles/orka-planning.jpg",
    alt: "Warm wooden desk with a laptop, coffee mug and a handwritten notepad in soft window light",
  },
  {
    category: "WEB3 / ENGINEERING",
    title: "What shipping on Stellar taught me",
    description:
      "Lessons from building payment flows, smart contracts and real product infrastructure.",
    date: "Nov 2026",
    isoDate: "2026-11",
    href: "https://dev.to/janvibuilds",
    image: "/articles/stellar-payments.jpg",
    alt: "Person holding a credit card while typing on a laptop, completing an online payment",
  },
  {
    category: "DESIGN & UX",
    title: "The details that make a product feel right",
    description:
      "A few thoughts on the small decisions that shape a better user experience.",
    date: "Oct 2026",
    isoDate: "2026-10",
    href: "https://dev.to/janvibuilds",
    image: "/articles/ux-details.jpg",
    alt: "Hand pinning a user flow map to a wall covered with UX wireframes and journey maps",
  },
];

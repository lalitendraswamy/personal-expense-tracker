type Name = "grid" | "list" | "wallet" | "up" | "down" | "plus" | "calendar" | "download" | "search" | "edit" | "trash" | "close" | "pie" | "chevron" | "coffee" | "travel" | "bill" | "bag" | "dots";
const paths: Record<Name, React.ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></>,
  list: <><path d="M9 6h12M9 12h12M9 18h12"/><path d="M3 6h1M3 12h1M3 18h1"/></>,
  wallet: <><rect x="3" y="5" width="18" height="15" rx="3"/><path d="M3 8V6a3 3 0 0 1 3-3h11M21 11h-5a2 2 0 0 0 0 4h5"/></>,
  up: <><path d="M7 17 17 7M8 7h9v9"/></>,
  down: <><path d="m7 7 10 10M8 17h9V8"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></>,
  edit: <><path d="m4 20 4-1 12-12-3-3L5 16zM14 7l3 3"/></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 10v7M14 10v7"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  pie: <><path d="M11 3a9 9 0 1 0 10 10H11z"/><path d="M14 3v7h7a9 9 0 0 0-7-7z"/></>,
  chevron: <path d="m9 6 6 6-6 6"/>,
  coffee: <><path d="M3 8h14v7a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4zM17 9h2a2 2 0 0 1 0 4h-2M7 3v2M12 3v2"/></>,
  travel: <><path d="m3 14 8-4 3-7 3 1-2 7 6 5-1 2-7-3-5 5-2-1 3-6-5 2z"/></>,
  bill: <><path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6"/></>,
  bag: <><path d="M4 8h16l-1 13H5zM8 9V6a4 4 0 0 1 8 0v3"/></>,
  dots: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>
};
export function Icon({ name, size = 20 }: { name: Name; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}
export const categoryIcon: Record<string, Name> = { Food: "coffee", Travel: "travel", Bills: "bill", Shopping: "bag", Others: "dots" };

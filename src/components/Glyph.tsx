const paths = {
  mountain: "M2 19 9 6l4 7 3-5 6 11ZM6.8 10.5l2.5 1.8 2.1-1.8M16 2v3M14.5 3.5h3",
  frame: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  user: "M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0",
  path: "M2 17Q8-6 22 17M2 20h20M10 6a2 2 0 1 0 4 0 2 2 0 1 0-4 0",
  before: "M16 5 9 12l7 7",
  after: "M8 5l7 7-7 7",
  telescope: "M2 10 18 3l3 7-16 6ZM5 9l2 6M15 5l2 6M12 14 8 22M12 14l5 8",
  dome: "M2 18h20M5 18v-3a7 7 0 0 1 14 0v3M9 15v3m6-3v3M14 8l3-6M10 8l1-4",
  comet: "M4 11 17 3M13 17l8-9M10 13 21 3M14 16a5 5 0 1 1-10-2 5 5 0 1 1 10 2ZM6 15l2-1 1 2",
  right: "M4 12h16m-6-6 6 6-6 6",
  left: "M20 12H4m6-6-6 6 6 6",
  orbit: "M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-18 6c1 3 8 0 12-3s10-9 8-10c-1-1-3-.5-5 0",
  focus: "M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM12 1v6M12 17v6M1 12h6M17 12h6M13 12a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z",
  calendar: "M3 5h18v16H3ZM7 3v4M17 3v4M3 10h18M7 14h2M12 14h2M7 17h2",
  close: "m5 5 14 14M5 19 19 5",
  pause: "M9 5v14M15 5v14",
  play: "M7 4v16l12-8Z",
  lapse: "M3 5v14l9-7ZM12 5v14l9-7Z",
  plus: "M5 12h14M12 5v14",
  minus: "M5 12h14",
  search: "M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 1 1 13 0ZM15 15l6 6",
  pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 6v6l4 2",
  arc: "M5 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM14 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM23 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM5 9l5 6m4 0 6-8",
  down: "M5 9l7 7 7-7",
  star: "M12 2c1 8 2 9 10 10-8 1-9 2-10 10-1-8-2-9-10-10 8-1 9-2 10-10Z",
  moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
  book: "M3 5c3-1 6-1 9 1 3-2 6-2 9-1v14c-3-1-6-1-9 1-3-2-6-2-9-1ZM12 6v14"
};
export default function Glyph({ icon, size = 20 }: { icon: keyof typeof paths; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[icon]} />
    </svg>
  );
}

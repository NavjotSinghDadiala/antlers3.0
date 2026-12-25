interface AntlersMarkProps {
  className?: string;
}

export function AntlersMark({ className = "h-8 w-8" }: AntlersMarkProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="11"
        className="fill-[#141d19] stroke-white/15"
        strokeWidth="1.2"
      />
      <path
        d="M14.5 29C14.5 23.5 11.5 20.5 9.5 16.5C8.5 14.5 8.5 12 9.5 10.5M12.5 21.5C14.5 19.5 15.8 17 16 14M10.5 17.5C12.2 16.8 13.5 15.5 14 13.8"
        stroke="#D99B52"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M25.5 29C25.5 23.5 28.5 20.5 30.5 16.5C31.5 14.5 31.5 12 30.5 10.5M27.5 21.5C25.5 19.5 24.2 17 24 14M29.5 17.5C27.8 16.8 26.5 15.5 26 13.8"
        stroke="#D99B52"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 29C16.2 27.2 18 26.5 20 26.5C22 26.5 23.8 27.2 25.5 29"
        stroke="#F5F3EE"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

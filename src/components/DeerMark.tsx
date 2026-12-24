export function DeerMark({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      {/* Gentle minimal antlers */}
      <path
        d="M9.5 11.2L7 6.5M7 6.5L5 5.6M7 6.5L8.2 4.4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 11.2L21 6.5M21 6.5L23 5.6M21 6.5L19.8 4.4"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Soft rounded ears */}
      <path
        d="M9.2 12.2C6.8 11.2 5.3 12.4 5.8 14.3C6.1 15.4 7.7 15.8 9.2 15"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M18.8 12.2C21.2 11.2 22.7 12.4 22.2 14.3C21.9 15.4 20.3 15.8 18.8 15"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Serene deer face */}
      <path
        d="M9 13.8C9 11.2 11.2 10 14 10C16.8 10 19 11.2 19 13.8C19 17.8 16.9 22 14 22C11.1 22 9 17.8 9 13.8Z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Quiet eyes */}
      <circle cx="11.6" cy="15.2" r="0.9" fill="currentColor" />
      <circle cx="16.4" cy="15.2" r="0.9" fill="currentColor" />
      {/* Tiny nose */}
      <ellipse cx="14" cy="18.6" rx="1.4" ry="0.9" fill="currentColor" />
    </svg>
  );
}

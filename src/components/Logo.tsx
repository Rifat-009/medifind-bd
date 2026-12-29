interface LogoProps {
  className?: string;
}

export function Logo({ className = 'w-8 h-8' }: LogoProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 3C12.268 3 6 9.152 6 16.742C6 26.25 18.08 35.87 19.34 36.84C19.73 37.14 20.27 37.14 20.66 36.84C21.92 35.87 34 26.25 34 16.742C34 9.152 27.732 3 20 3Z"
        fill="#0B63CE"
      />
      <circle cx="20" cy="16.5" r="8.25" fill="#FFFFFF" />
      <rect x="18.1" y="11.4" width="3.8" height="10.2" rx="1" fill="#0F9D75" />
      <rect x="14.9" y="14.6" width="10.2" height="3.8" rx="1" fill="#0F9D75" />
    </svg>
  );
}

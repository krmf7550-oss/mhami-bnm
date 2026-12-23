/**
 * Minimal architectural emblem inspired by Sohar coastal limestone arches
 * representing North Al Batinah Municipality Administrative & Financial Affairs.
 */
export function BrandMark({ inverse = false }: { inverse?: boolean }) {
  const stroke = inverse ? '#D7EFEA' : '#0E6B5C';
  const fill = inverse ? '#0E6B5C' : '#EBF4F2';
  return (
    <svg
      width="36"
      height="36"
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="36" height="36" rx="8" fill={fill} />
      <path
        d="M9 26V16.5C9 11.8 13 8.5 18 7C23 8.5 27 11.8 27 16.5V26"
        stroke={stroke}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 26V19C14 16.8 15.8 15 18 15C20.2 15 22 16.8 22 19V26"
        stroke={stroke}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.5 26H28.5"
        stroke={stroke}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

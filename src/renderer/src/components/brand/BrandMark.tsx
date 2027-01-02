import React from 'react';

export const BrandMark = ({ size = 22, className = '' }: { size?: number; className?: string }) => (
    <svg
        className={className}
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
    >
        <path
            d="M5.8 8.6C5.8 6.56 7.46 4.9 9.5 4.9h5c2.04 0 3.7 1.66 3.7 3.7v4.1c0 2.6-2.1 4.7-4.7 4.7h-3c-2.6 0-4.7-2.1-4.7-4.7V8.6Z"
            stroke="currentColor"
            strokeWidth="1.65"
            strokeLinejoin="round"
        />
        <path d="M12 4.9V3.1" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
        <circle cx="12" cy="2.7" r="1.25" fill="#FF6B2C" />
        <circle cx="9.45" cy="10.1" r="1.05" fill="currentColor" />
        <circle cx="14.55" cy="10.1" r="1.05" fill="currentColor" />
        <path d="M9.6 13.05h4.8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M3.9 10.5v3.1M20.1 10.5v3.1" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
    </svg>
);

export default BrandMark;

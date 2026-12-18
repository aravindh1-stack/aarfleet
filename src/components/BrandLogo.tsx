import React from 'react';

interface BrandLogoProps {
  className?: string;
  alwaysDark?: boolean;
  alt?: string;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className = 'h-9 w-auto object-contain',
  alwaysDark = false,
  alt = 'AarFleet',
}) => {
  if (alwaysDark) {
    return (
      <img
        src="/assets/aarfleet-dark.png"
        alt={alt}
        className={className}
      />
    );
  }

  return (
    <>
      <img
        src="/assets/aarfleet-light.png"
        alt={alt}
        className={`${className} block dark:hidden`}
      />
      <img
        src="/assets/aarfleet-dark.png"
        alt={alt}
        className={`${className} hidden dark:block`}
      />
    </>
  );
};

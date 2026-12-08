import { useState } from 'react';
import { Box } from 'lucide-react';

interface BrandImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackColor?: string;
}

export function BrandImage({
  src,
  alt,
  className = '',
  fallbackColor = '#FDCC0D'
}: BrandImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#0b111c] border border-[#32527B]/40 p-3 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Box className="w-8 h-8 mb-1.5" style={{ color: fallbackColor }} />
        <span className="sgx-type-caption text-[10px] text-[var(--ink-muted)] truncate max-w-full">
          {alt}
        </span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

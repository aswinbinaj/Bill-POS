import { useState } from 'react';
import { Leaf } from 'lucide-react';
import { cn } from '../utils/cn';

interface ProductImageProps {
  src?: string;
  productId?: string;
  alt: string;
  className?: string;
}

export function ProductImage({ src, productId, alt, className }: ProductImageProps) {
  const [failed, setFailed] = useState(false);
  const resolvedSrc = src || (productId ? `/products/${productId}.png` : undefined);

  if (!resolvedSrc || failed) {
    return (
      <div
        className={cn(
          'flex items-center justify-center bg-[#F0FDF4] text-[#15803D]/60 select-none',
          className
        )}
        aria-label={alt}
      >
        <Leaf className="w-6 h-6" />
      </div>
    );
  }

  return (
    <img
      src={resolvedSrc}
      alt={alt}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className={cn('object-contain bg-white', className)}
    />
  );
}

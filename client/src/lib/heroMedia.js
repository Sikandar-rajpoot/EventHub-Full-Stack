import mobile from '../assets/home-hero-640.webp';
import medium from '../assets/home-hero-1200.webp';
import wide from '../assets/home-hero-1600.webp';

export const heroMedia = {
  mobile,
  medium,
  mobileQuery: '(max-width: 640px)',
  srcSet: `${medium} 1200w, ${wide} 1600w`,
  sizes: '(max-width: 1250px) 96vw, 1200px'
};

import type { ReactNode } from 'react';
import { useThemeContext } from '../context/themeContext';

interface TextureContainerProps {
  children?: ReactNode;
}

/** Wraps content in a div that carries the theme's image texture class (noise, paper, grain...). */
export default function TextureContainer({ children }: TextureContainerProps) {
  const { currentTheme } = useThemeContext();
  const texture = (currentTheme.data.imageTexture as string | undefined) || 'none';

  return (
    <div className={`relative w-full h-full ${texture}`}>
      {children}
    </div>
  );
}

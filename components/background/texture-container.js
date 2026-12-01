import { useThemeContext } from '../context/themeContext';

// export const imageTextureThemes = {
//   none: 'none',
//   noise: 'noise',
//   paper: 'paper',
//   grain: 'grain',
//   pixelated: 'pixelated',
// }


export default function TextureContainer({children}) {

  const { currentTheme } = useThemeContext();
const texture = currentTheme.data.imageTexture || "none";

// Set CSS variables for the gradient

  return (
    <div className={`relative w-full h-full ${texture}`}>
      {children}
    </div>
  );
}
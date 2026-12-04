import type { ReactNode } from "react";
import { INLINES, BLOCKS, MARKS } from "@contentful/rich-text-types";
import type { Options } from "@contentful/rich-text-react-renderer";
import type { ThemeValue } from "../../utils/themes/config/default-theme";
import { useThemeContext } from "../context/themeContext";
import { useAudioControls, playAudio } from "../navigation/audio-utils";
import { isExternalHref, linkProps } from "../utils/links";

// Create a custom hook to provide rich text options with audio support
export const useRichTextOptions = (): Options => {
  const { currentTheme } = useThemeContext();
  const { audioRefs } = useAudioControls();

  const getSound = (soundName: ThemeValue) => {
    const audioRef = typeof soundName === "string" ? audioRefs[soundName] : undefined;
    if (audioRef) {
      playAudio(audioRef, currentTheme.data.audioVolume, currentTheme.data.audioEnabled);
    }
  };

  return {
    renderMark: {
      [MARKS.BOLD]: (text: ReactNode) => <strong>{text}</strong>,
    },
    renderNode: {
      [INLINES.HYPERLINK]: (node, children) => {
        // Bare domains ("bluesky.com") become https:// links instead of resolving under /articles/.
        const link = linkProps(node.data.uri);
        const isExternal = isExternalHref(link.href);
        const clickSound = isExternal ? currentTheme.data.audioExternalLink : currentTheme.data.audioInternalLink;
        const hoverSound = currentTheme.data.audioInternalLinkHover;

        return (
          <a {...link} className="no-underline hover:underline"
            onClick={() => getSound(clickSound)}
            onMouseEnter={() => getSound(hoverSound)}
            style={{
              color:'var(--accent-pri)'
            }}
          >
            {children}
          </a>
        );
      },
    [BLOCKS.HEADING_2]: (_node, children) => {
      return <h2 className="mb-2 text-2xl font-normal">{children}</h2>;
    },
    [BLOCKS.HEADING_3]: (_node, children) => {
      return <h3 className="mb-2 text-xl font-normal">{children}</h3>;
    },
    [BLOCKS.HEADING_4]: (_node, children) => {
      return <h4 className="mb-2 text-lg font-normal">{children}</h4>;
    },
    [BLOCKS.HEADING_5]: (_node, children) => {
      return <h5 className="mb-2 text-base font-normal">{children}</h5>;
    },

    [BLOCKS.PARAGRAPH]: (_node, children) => {
      return <p className="mb-4">{children}</p>;
      },
      // [BLOCKS.TABLE]: (_node, children) => {
      //   return <table className="table-auto">{children}</table>;
      // },
      // [BLOCKS.EMBEDDED_ASSET]: (node) => {
      //   const { gatsbyImageData, description } = node.data.target;
      //   return (
        
      //     <ContentfulImage
      //     key={img.title}
      //     width={2000}
      //     height={1000}
      //     alt={`Cover Image for ${img.title}`}
      //     src={img.url}
      //   />
      //   );
      // },
    },
    renderText: (text: string) => {
      return text.split("\n").reduce<ReactNode[]>((children, textSegment, index) => {
        return [...children, index > 0 && <br key={index} />, textSegment];
      }, []);
    },
  };
};

// Legacy export for backwards compatibility
// export const RichTextOptions = {
//   renderMark: {
//     [MARKS.BOLD]: (text) => <strong>{text}</strong>,
//   },
//   renderNode: {
//     [INLINES.HYPERLINK]: (_node, children) => {
//       const { uri } = node.data;
//       return (
//         <a href={uri} className="no-underline hover:underline"
//           style={{
//             color:'var(--text-accent)'
//           }}
//         >
//           {children}
//         </a>
//       );
//     },
//     [BLOCKS.HEADING_2]: (_node, children) => {
//       return <h2 className="mb-2 text-2xl font-normal">{children}</h2>;
//     },
//     [BLOCKS.HEADING_3]: (_node, children) => {
//       return <h3 className="mb-2 text-xl font-normal">{children}</h3>;
//     },
//     [BLOCKS.HEADING_4]: (_node, children) => {
//       return <h4 className="mb-2 text-lg font-normal">{children}</h4>;
//     },
//     [BLOCKS.HEADING_5]: (_node, children) => {
//       return <h5 className="mb-2 text-base font-normal">{children}</h5>;
//     },
//     [BLOCKS.PARAGRAPH]: (_node, children) => {
//       return <p className="mb-4">{children}</p>;
//     },
//   },
//   renderText: (text) => {
//     return text.split("\n").reduce((children, textSegment, index) => {
//       return [...children, index > 0 && <br key={index} />, textSegment];
//     }, []);
//   },
// };

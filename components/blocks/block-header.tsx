import React from "react";
import { useThemeContext } from "../context/themeContext";
import { getResponsiveGridPositionClass, getTextAlignClass } from "../../utils/styleUtils";
import AnimatedText, { AnimTextOrder } from "../motion/animated-text";
import type { BlockHeaderData } from "../../lib/contentful/types";

const getHeightClass = (heightVh: unknown) => {
  return `h-[${heightVh || 33}vh]`;
};

/**
 * Page header block that displays a title and content with animated text,
 * responsive grid positioning, and theme-driven styling.
 * @component
 * @category blocks
 * @param {Object} props - Component props
 * @param {Object} props.data - Contentful entry data for the header block
 * @param {string} [props.data.title] - Small subtitle displayed above the main content
 * @param {string} [props.data.content] - Main heading content displayed as h2
 * @param {boolean} [props.data.primaryPageHeader] - Whether this is the primary page header (affects height)
 * @example
 * // Basic header with title and content
 * <BlockHeader
 *   data={{
 *     title: "About Us",
 *     content: "Building the future of web experiences"
 *   }}
 * />
 * @example
 * // Header with only main content, no subtitle
 * <BlockHeader
 *   data={{
 *     content: "Welcome to our platform"
 *   }}
 * />
 */
export default function BlockHeader({ data }: { data: BlockHeaderData }) {
  const { currentTheme } = useThemeContext();
  const t = currentTheme.data;
  const str = (value: unknown, fallback: string) => (typeof value === "string" && value ? value : fallback);
  const num = (value: unknown, fallback: number) => (typeof value === "number" && value ? value : fallback);

  return (
    <div className={`relative w-full flex items-end ${getHeightClass(currentTheme.data.headerHeight)}`}>
      <div className="w-full">
        <div
          className={`grid grid-cols-12 gap-6 content-end items-end w-full`}
        >
          <div
            className={`o-edit-outline flex flex-col items-start ${(() => {
              const positions = {
                sm: str(t.headerTextPositionSm, str(t.headerTextPosition, "0-0")),
                md: str(t.headerTextPositionMd, str(t.headerTextPosition, "0-0")),
                lg: str(t.headerTextPositionLg, str(t.headerTextPosition, "0-0")),
                xl: str(t.headerTextPositionXl, str(t.headerTextPosition, "0-0")),
              };
              const colSpans = {
                sm: num(t.headerTextColSpanSm, 3),
                md: num(t.headerTextColSpanMd, 3),
                lg: num(t.headerTextColSpanLg, 3),
                xl: num(t.headerTextColSpanXl, 3),
              };
              const gridClasses = getResponsiveGridPositionClass(positions, colSpans);
              return gridClasses;
            })()}`}
          >
            {data.title && (
              <div
                className={`eyebrow mb-4 text-xs font-normal ${getTextAlignClass(str(t.headerTextAlign, ""))}`}
                style={{ color: 'var(--subtext-color)' }}
              >
                <AnimatedText
                  content={data.title}
                  type={currentTheme.data.textAnimationSec}
                  delay={AnimTextOrder.TWO}
                />
              </div>
            )}

            {data.content && (
              <h2 className={`leading-normal font-normal text-2xl lg:text-4xl text-balance ${getTextAlignClass(str(t.headerTextAlign, ""))}`}>
                <AnimatedText
                  content={data.content}
                  type={currentTheme.data.textAnimation}
                  delay={AnimTextOrder.TWO}
                />
              </h2>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
    // <div
    //   className={`flex flex-col justify-end relative px-8 ${data.primaryPageHeader === true ? "h-vhh" : "h-vh33"}`}
    // >
    //   <div className="grid grid-cols-12 gap-6 content-end items-end w-full">
    //     <div className="col-span-12 md:col-span-8 lg:col-span-8">
    //       {data.title && (
    //         <h4
    //           className="mb-4 text-xs font-normal"
    //           style={{color:'var(--subtext-color)'}} 
    //         >
    //           <AnimatedText
    //             content={data.title}
    //             type={currentTheme.data.textAnimationSec}
    //             delay={AnimTextOrder.TWO}
    //           >
    //           </AnimatedText>
    //         </h4>
    //       )}

    //       {data.content && (
    //         <h2 className="leading-normal font-normal ~text-2xl/4xl text-balance">
             
    //           <AnimatedText
    //             content={data.content}
    //             type={'none'}
    //             delay={AnimTextOrder.TWO}
    //           />
    //         </h2>
    //       )}


    //     </div>
    //   </div>
    // </div>
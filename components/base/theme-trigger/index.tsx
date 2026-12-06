"use client";
import React from "react";
import { useThemeContext } from "../../context/themeContext";
import { themes } from "../../../utils/theme";
import { buttonClasses } from "../button/button";
import { ButtonType } from "../button/button.util";

export default function ThemeTrigger() {
  const { currentTheme, updateTheme } = useThemeContext();
  const themeKeys = Object.keys(themes);
  const currentIndex = Math.max(0, themeKeys.indexOf(currentTheme.data.key ?? ""));

  const selectNextTheme = () => {
    const nextIndex = (currentIndex + 1) % themeKeys.length;
    const nextThemeKey = themeKeys[nextIndex];
    const nextTheme = themes[nextThemeKey as keyof typeof themes];
    updateTheme(nextTheme);
  };

  return (
    <div className="col-span-1 col-start-5 row-start-1 justify-self-end pointer-events-auto goo group">
      <div className="flex relative gap-2 items-center">
        <div
          className="flex gap-2 items-center p-2 bg-[var(--surface2)] rounded-xl transition-all cursor-pointer duration-600"
          onClick={selectNextTheme}
          style={{
            backgroundColor: String(currentTheme.data.accentPri ?? ""),
            color: String(currentTheme.data.textColor ?? ""),
          }}
        >
          <div
            className="flex gap-2 items-center text-sm rounded-md"
            style={{
              backgroundColor: String(currentTheme.data.accentPri ?? ""),
              color: String(currentTheme.data.textColor ?? ""),
            }}
          >
            {currentTheme.name}
          </div>
          {/* Decorative: the wipe on hover; the whole trigger is the control. */}
          <span aria-hidden="true" className={buttonClasses({ type: ButtonType.PRIMARY, effect: "wipe" })} />
        </div>
{/* 
        <div
          onClick={toggleThemeEditor}
          className="absolute right-0 w-10 h-10 bg-teal-400 rounded-full  group-hover:translate-x-[0px] transition-all duration-300"
        ></div> 
        <div className="absolute w-10 h-10 bg-teal-400 rounded-full translate-x-[-50px] group-hover:translate-x-[0px] transition-all duration-300"></div>  */}
      </div>
    </div>
  );
}

//return (
//   <div className="flex z-50 gap-1 self-center p-1 bg-gray-600 rounded-xl backdrop-blur-lg pointer-events-auto">
//     <div className="flex gap-1 p-2 rounded-lg aspect-square"
//     style={{
//       backgroundColor: "var(--body-background-color)",
//     }}
//     >
//       <Logo logo={logo} />
//     </div>

//     <div className="flex gap-1 p-1 rounded-lg border border-gray-600">

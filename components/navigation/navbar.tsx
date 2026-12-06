import dynamic from "next/dynamic";
import React, { useRef } from "react";
import { useState } from "react";
import { useThemeContext } from "../context/themeContext";
import { useAudioControls, playAudio } from "../navigation/audio-utils";
const NavBarAwwwards = dynamic(() => import("./navbar-awwwards"));
const NavBarApplause = dynamic(() => import("./navbar-applause"));
const NavBarApplauseMain = dynamic(() => import("./navbar-applause-main"));
const NavBarAwwwards2 = dynamic(() => import("./navbar-awwwards2"));
const NavBarAwwwardsGlass = dynamic(() => import("./navbar-awwwards-glass"));
import { pagePathFromSlug } from "../utils/links";
import type { MenuItem } from "../context/menuContext";
import type { ContentfulAsset } from "../../lib/contentful/types";
import type { ThemeValue } from "../../utils/themes/config/default-theme";
import type { NavPage } from "./nav-types";

interface NavBarProps {
  /** Menu entries from the Contentful settings entry */
  data?: MenuItem[] | null;
  logo?: ContentfulAsset | null;
}

export default function NavBar({ data, logo }: NavBarProps) {
  const { currentTheme } = useThemeContext();
  const sound = currentTheme.data.audioPageTransitionStart || 'click'; // fallback to 'click'
  const { audioRefs } = useAudioControls();


  const menuRef = useRef<HTMLDivElement>(null);
  //const { scrollPosition } = useScrollPosition();

  const pages: NavPage[] = [
    ...(Array.isArray(data) && data.length > 0
      ? data.map((page) => ({
          id: page?.slug,
          title: page?.title,
          icon: typeof page?.icon === "string" ? page.icon : undefined,
          url: pagePathFromSlug(page?.slug),
        }))
      : []), // Fallback to an empty array if slugs is not an array or is empty
  ];

  // Check if pages is not empty before accessing pages[0].id
  const [activePage, setActivePage] = useState<string | null | undefined>(
    pages.length > 0 ? pages[0].id : null
  ); // Set to null or a default value




  const getNavigationPositionClass = (navigationPosition: ThemeValue) => {
    switch (navigationPosition) {
      case "topLeft":
        return "(col-start-2 col-span-1 row-span-1 row-start-1) w-fit";
      case "topCenter":
        return "col-start-3 col-span-1 row-span-1 row-start-1 w-fit mx-auto";
      case "topRight":
        return "col-start-4 col-span-1 row-span-1 row-start-1 w-fit";
      case "bottomLeft":
        return "col-start-1 col-span-1 row-span-1 row-start-5 w-fit";
      case "bottomCenter":
        return "col-start-3 col-span-1 row-span-1 row-start-5 w-fit mx-auto";
      case "bottomRight":
        return "col-start-3 col-span-1 row-span-1 row-start-5 w-fit";
      case "leftCenter":
        return "col-start-1 col-span-1 row-span-1 row-start-3 flex flex-col w-[40px] writing-mode-sideways-rl ml-4";
      case "rightCenter":
        return "col-start-5 col-span-1 row-span-1 row-start-3 flex flex-col w-[40px] writing-mode-sideways-rl mr-4";
      default:
        return "col-start-2 col-span-1 row-span-1 row-start-1";
    }
  };

  // export const navigationOptions = {
  //     floating: true,
  //     shadow: true,
  //     shadowColor: {
  //       default: 'default',
  //       accent: 'accent',
  //     },
  //     shadowSize:{
  //       sm:'sm',
  //       md:'md',
  //       lg:'lg',
  //     }
  //   }




  // useEffect(() => {
  //   if (menuRef.current && menuDragRef.current) {
  //     // Initialize Draggable when both menuRef and menuDragRef are available
  //     Draggable.create(menuRef.current, {
  //       type: "x,y",
  //       edgeResistance: 0.65,
  //       trigger: menuDragRef.current, // Use menuDragRef.current instead of menuDragRef
  //     });
  //   }
  // }, [menuRef, menuDragRef]); // Include both refs in the dependency array to handle re-renders correctly

  //  ${getShadowSizeClass(currentTheme.data.navShadowSize)}
  // boxShadow: `0 10px 15px -3px ${currentTheme.data.navShadow}, 0 4px 49px -4px ${currentTheme.data.navShadow}`,

    // const renderDynamicIcon = (iconName, size = 20) => {
      
    //   if (iconName === 'Brain') {
    //     return <Brain size={size} />;
    //   }
    //   if (iconName === 'Barbell') {
    //     return <Barbell size={size} />;
    //   }
    //   if (iconName === 'BookOpenText') {
    //     return <BookOpenText size={size} />;
    //   } 
    //   if (iconName === 'Eyes') {
    //     return <Eyes size={size} />;
    //   }
    //   if (iconName === 'Fingerprint') {
    //     return <Fingerprint size={size} />;
    //   }
    //   if (iconName === 'Intersect') {
    //     return <Intersect size={size} />;
    //   }
    //   if (iconName === 'Panorama') {
    //     return <Panorama size={size} />;
    //   }
    //   if (iconName === 'Smiley') {
    //     return <Smiley size={size} />;
    //   }
    // };


    const getSound = (soundName: ThemeValue) => {
      // Use the public playAudio function directly
      const audioRef = typeof soundName === "string" ? audioRefs[soundName] : undefined;
      if (audioRef) {
        playAudio(audioRef, currentTheme.data.audioVolume, currentTheme.data.audioEnabled);
      }
    };
  
    

  // Handle navigation link click with sound
  const handleNavClick = (pageId?: string) => {
    getSound(sound);
    setActivePage(pageId);
  };

        {/* {currentTheme.data.navFloating && (
        <div
          ref={menuDragRef}
          className="flex items-center px-2 w-2 h-2 text-lg text-white bg-white"
          style={{ color: "var(--text-accent)" }}
        ></div>
      )} */}
      {/* <p>{currentTheme.data.navigationOptions?.floating === true ? 'true' : 'false'}</p>
      <p>{currentTheme.data.navigationOptions?.shadow === true ? 'true' : 'false'}</p> */}
  
                {/* <span className="flex relative items-center px-3 py-3 text-xs uppercase rounded-lg cursor-pointer">
          
            </span> */}
          {/* <Button
            label={page.title}
            sound={ButtonSound.CLICK}
            type={ButtonType.TRANSPARENT}
            ></Button> */}

  const renderNavigation = (theme: ThemeValue) => {

    switch (theme) {
      case "awwwards":
        return (
          <NavBarAwwwards 
            pages={pages} 
            activePage={activePage} 
            currentTheme={currentTheme} 
            handleNavClick={handleNavClick} 
          />
        );
        case "awwwards2":
          return (
            <NavBarAwwwards2 
              pages={pages} 
              activePage={activePage} 
              currentTheme={currentTheme} 
              handleNavClick={handleNavClick} 
              logo={logo}
            />
          );
          case "awwwardsGlass":
            return (
              <NavBarAwwwardsGlass 
                pages={pages} 
                activePage={activePage} 
                currentTheme={currentTheme} 
                handleNavClick={handleNavClick} 
              />
            );
      case "applause":
        return (
          <NavBarApplause 
            pages={pages} 
            activePage={activePage} 
            currentTheme={currentTheme} 
            handleNavClick={handleNavClick} 
          />
        );
      case "applauseMain":
        return (
          <NavBarApplauseMain 
            pages={pages} 
            activePage={activePage} 
            currentTheme={currentTheme} 
            handleNavClick={handleNavClick} 
          />
        );
      default:
        return (
          <NavBarAwwwards 
            pages={pages} 
            activePage={activePage} 
            currentTheme={currentTheme} 
            handleNavClick={handleNavClick} 
          />
        );
    }
  };

  return (
    <div
      ref={menuRef}
      className={`
        ${getNavigationPositionClass(currentTheme.data.navPosition)} 
       z-50
      `}
    >
        {renderNavigation(currentTheme?.data?.navTheme)}
      {/* <NavBarApplauseMain 
            pages={pages} 
            activePage={activePage} 
            currentTheme={currentTheme} 
            handleNavClick={handleNavClick} 
          /> */}
    </div>
  );
}



{/* 

if custom
style={{
        backgroundColor: `${
          currentTheme.data.navStyle === "solid"
            ? currentTheme.data.navBg
            : "transparent"
        }`,
        boxShadow: `0 10px 15px -3px ${currentTheme.data.navShadow}, 0 4px 49px -4px ${currentTheme.data.navShadow}`,
      }}
       */}
{/* ${getShadowSizeClass(currentTheme.data.navShadowSize)} */}
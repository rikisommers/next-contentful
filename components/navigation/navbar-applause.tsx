'use client';

import Link from "next/link";
import { motion } from "../../utils/motion";
import React, { useEffect, useState, useRef } from "react";
import { Brain } from "@phosphor-icons/react/dist/icons/Brain";
import { Barbell } from "@phosphor-icons/react/dist/icons/Barbell";
import { BookOpenText } from "@phosphor-icons/react/dist/icons/BookOpenText";
import { Eyes } from "@phosphor-icons/react/dist/icons/Eyes";
import { Fingerprint } from "@phosphor-icons/react/dist/icons/Fingerprint";
import { Intersect } from "@phosphor-icons/react/dist/icons/Intersect";
import { Panorama } from "@phosphor-icons/react/dist/icons/Panorama";
import { Smiley } from "@phosphor-icons/react/dist/icons/Smiley";
import { DiamondsFour } from "@phosphor-icons/react/dist/icons/DiamondsFour";
import type { NavBarVariantProps, NavPage } from "./nav-types";

interface NavItemProps {
  page: NavPage;
  activePage: NavBarVariantProps["activePage"];
  handleNavClick: NavBarVariantProps["handleNavClick"];
  mousePosition: { x: number; y: number };
  containerRect: DOMRect | null;
  isMouseInContainer: boolean;
}

export default function NavBarApplause({
  pages,
  activePage,
  currentTheme,
  handleNavClick,
}: NavBarVariantProps) {
  // State to track mouse position globally
  const [mousePosition, setMousePosition] = useState({ x: 0, y: 0 });
  const [containerRect, setContainerRect] = useState<DOMRect | null>(null);
  const [isMouseInContainer, setIsMouseInContainer] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);


  const getNavigationPositionClass = (navigationPosition: unknown) => {
    switch (navigationPosition) {
      case "topLeft":
      case "topCenter":
      case "topRight":
        return "margin-auto items-start";
      case "bottomLeft":
      case "bottomCenter":
      case "bottomRight":
        return "margin-auto mb-8 items-end";
      case "leftCenter":
        return "col-start-1 col-span-1 row-span-1 row-start-3 flex flex-col w-[40px] writing-mode-sideways-rl ml-4";
      case "rightCenter":
        return "col-start-5 col-span-1 row-span-1 row-start-3 flex flex-col w-[40px] writing-mode-sideways-rl mr-4";
      default:
        return "col-start-2 col-span-1 row-span-1 row-start-1";
    }
  };


  


  // Handle mouse movement at the container level
  const handleContainerMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!containerRef.current) return;
    
    const rect = containerRef.current.getBoundingClientRect();
    // Calculate mouse position relative to the container
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    
    setMousePosition({ x, y });
    setContainerRect(rect);
  };
  
  // Handle mouse enter/leave for the container
  const handleContainerMouseEnter = () => {
    setIsMouseInContainer(true);
  };
  
  const handleContainerMouseLeave = () => {
    setIsMouseInContainer(false);
  };
  
  return (
    <div 
      ref={containerRef}
      className={`        
        ${getNavigationPositionClass(currentTheme?.data?.navPosition)} 
        relative z-50 flex self-center gap-1 pointer-events-auto
      `}
      onMouseMove={handleContainerMouseMove}
      onMouseEnter={handleContainerMouseEnter}
      onMouseLeave={handleContainerMouseLeave}
    >
     
      
      {pages.map((page) => (
        <NavItem 
          key={page.id}
          page={page}
          activePage={activePage}
          handleNavClick={handleNavClick}
          mousePosition={mousePosition}
          containerRect={containerRect}
          isMouseInContainer={isMouseInContainer}
        />
      ))}
    </div>
  );
}

// Helper function to calculate distance between two points
const distancePoints = (x1: number, y1: number, x2: number, y2: number) => Math.sqrt((x1-x2)*(x1-x2)+(y1-y2)*(y1-y2));

// Separate component for each nav item to handle individual hover effects
function NavItem({ page, activePage, handleNavClick, mousePosition, containerRect, isMouseInContainer }: NavItemProps) {
  const [scale, setScale] = useState(1);
  const displayScale = isMouseInContainer ? scale : 1;
  const divRef = useRef<HTMLDivElement>(null);
  
  // Base size (66px)
  const baseSize = 48;
  // Max size (90px)
  const maxSize = 66;
  // Maximum distance for scaling effect (in pixels)
  const maxDistance = 150;
  
  // Update scale based on mouse position
  useEffect(() => {
    // Outside the container the item is drawn at scale 1 (see displayScale).
    if (!isMouseInContainer) return;
    
    if (!divRef.current || !containerRect) return;
    
    const rect = divRef.current.getBoundingClientRect();
    
    // Calculate the center of the element
    const elementCenterX = rect.left + rect.width / 2;
    const elementCenterY = rect.top + rect.height / 2;
    
    // Calculate the mouse position
    const mouseX = containerRect.left + mousePosition.x;
    const mouseY = containerRect.top + mousePosition.y;
    
    // Calculate the distance between the mouse and the element's center
    const distance = distancePoints(mouseX, mouseY, elementCenterX, elementCenterY);
    
    // If the distance is greater than the maximum distance, return to initial size
    if (distance >= maxDistance) {
      setScale(1);
      return;
    }
    
    // Calculate the scale based on the distance
    // Closer to center = larger scale
    // At center (distance = 0) = maximum scale
    // At maxDistance = minimum scale (1)
    const distanceScale = 1 - (distance / maxDistance);
    
    // Calculate the new size based on the distance scale
    const newSize = baseSize + (maxSize - baseSize) * distanceScale;
    setScale(newSize / baseSize);
  }, [mousePosition, containerRect, isMouseInContainer]);
  


  const renderDynamicIcon = (iconName?: string, size = 20) => {
      
    if (iconName === 'Brain') {
      return <Brain size={size} />;
    }
    if (iconName === 'Barbell') {
      return <Barbell size={size} />;
    }
    if (iconName === 'BookOpenText') {
      return <BookOpenText size={size} />;
    } 
    if (iconName === 'Eyes') {
      return <Eyes size={size} />;
    }
    if (iconName === 'Fingerprint') {
      return <Fingerprint size={size} />;
    }
    if (iconName === 'Intersect') {
      return <Intersect size={size} />;
    }
    if (iconName === 'Panorama') {
      return <Panorama size={size} />;
    }
      if (iconName === 'Smiley') {
        return <Smiley size={size} />;
      }
      if (iconName === 'DiamondsFour') {
        return <DiamondsFour size={size} />;
      }
  };
  
  
  return (
    <motion.div 
      ref={divRef}
      className="rounded-lg aspect-square"
      style={{
        backgroundColor: activePage === page.id ? "var(--accent-pri)" : "var(--surface1)",
        color: activePage === page.id ? "var(--text-color)" : "var(--text-color-inv)",
      }}
      initial={{
        width: "48px",
        height: "48px",
      }}
      animate={{
        width: `${Math.round(48 * displayScale)}px`,
        height: `${Math.round(48 * displayScale)}px`,
      }}
      transition={{
        duration: 0.1,
        ease: 'easeOut'
      }}
    >
      <Link
        href={page.url}
        aria-label={page.title}
        scroll={false}
        onClick={() => handleNavClick(page.id)}
        className="relative flex items-center justify-center w-full h-full p-3 text-sm no-underline uppercase"

      >
            
            {page.icon && renderDynamicIcon(page.icon, 20)}
            {!page.icon && page.title}
    
      </Link>
    </motion.div>
  );
}

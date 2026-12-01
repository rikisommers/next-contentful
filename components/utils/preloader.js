import React from "react";
//import "../../styles/preloader.scss";

const Preloader = ({ show, logo}) => {
  return (
    <div 
      className={`${show ? 'translate-y-0' : '-translate-y-full'} fixed flex items-center justify-center left-0 z-[9999] pointer-events-none w-full h-full 
        transition-[transform,background-color] duration-600 ease-in-out top-0`}
      style={{
        backgroundColor: 'var(--body-background-color)',
      }} 
    >
{/*      
        <h1 className="text-white">{data}</h1> */}
        {logo &&
        <div className="w-24 h-24">
        {/* eslint-disable-next-line @next/next/no-img-element -- small icon or logo; next/image has nothing to optimise */}
        <img
          src={logo.url}
          alt=""
          width={96}
          height={96}
          className="h-full"
        />
        </div>
        }
    </div>
  );
};

export default Preloader;

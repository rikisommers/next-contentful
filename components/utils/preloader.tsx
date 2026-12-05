import React from "react";
//import "../../styles/preloader.scss";

/**
 * Full-screen cover shown while the first page loads: the site logo and the CMS loading text.
 * @param {Object} props
 * @param {boolean} props.show - Whether the cover is in view
 * @param {string} [props.data] - Loading text from the Contentful settings entry
 * @param {{url: string}} [props.logo] - Site logo
 */
interface PreloaderProps {
  show: boolean;
  data?: string | null;
  logo?: { url: string } | null;
}

const Preloader = ({ show, data, logo }: PreloaderProps) => {
  return (
    <div
      aria-hidden={!show}
      className={`${show ? 'translate-y-0' : '-translate-y-full'} fixed flex flex-col gap-4 items-center justify-center left-0 z-[9999] pointer-events-none w-full h-full 
        transition-[transform,background-color] duration-600 ease-in-out top-0`}
      style={{
        backgroundColor: 'var(--body-background-color)',
      }} 
    >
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
        {data && (
          <p role="status" className="text-sm" style={{ color: 'var(--text-color)' }}>
            {data}
          </p>
        )}
    </div>
  );
};

export default Preloader;

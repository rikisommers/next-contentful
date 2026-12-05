'use client';

import React from "react";
import Link from "next/link";
import { logoStyle, logoBackground } from "../../utils/theme";
import type { ContentfulAsset } from "../../lib/contentful/types";
import type { ThemeValue } from "../../utils/themes/config/default-theme";

type LogoAsset = Pick<ContentfulAsset, "url" | "title">;

export function LogoImage({ logo }: { logo?: LogoAsset | null }) {
  if (!logo?.url) return null;
  return (
    <div className={`flex justify-center items-center p-1 w-[32px] h-[32px]`}>
      {/* eslint-disable-next-line @next/next/no-img-element -- small icon or logo; next/image has nothing to optimise */}
      <img src={logo.url} alt={logo.title} title={logo.title} width={24} height={24} className="w-auto h-full" />
    </div>
  );
}

export function LogoText({ title }: { title?: string | null }) {
  return (
    <span className="pr-2 text-base font-semibold text-[var(--text-color)]">{title}</span>
  );
}

export function LogoImageAndText({ logo, title }: { logo?: LogoAsset | null; title?: string | null }) {
  return (
    <div className="flex gap-2 items-center">
      <LogoImage logo={logo} />
      <LogoText title={title} />
    </div>
  );
}

const getLogoType = (type: ThemeValue, logo?: LogoAsset | null, title?: string | null) => {
  switch (type) {
    case logoStyle.image:
      return <LogoImage logo={logo} />;
    case logoStyle.imageAndText:
      return <LogoImageAndText logo={logo} title={title} />;
    case logoStyle.text:
      return <LogoText title={title} />;
  }
}

interface LogoProps {
  logo?: LogoAsset | null;
  /** A `logoStyle` value from the theme */
  type?: ThemeValue;
  title?: string | null;
  /** A `logoBackground` value from the theme */
  background?: ThemeValue;
}

export default function Logo({ logo, type, title, background }: LogoProps) {
  return (
    <Link href="/" aria-label={title ? `${title}, home` : "Home"}>
     <div
     className={`flex relative z-50 items-center p-1 rounded-xl cursor-pointer pointer-events-auto ${background == logoBackground.solid  ? "bg-[var(--surface2)]" : "bg-transparent"}`}
    >
      {getLogoType(type, logo, title)}
    </div>
    </Link>
  );
}
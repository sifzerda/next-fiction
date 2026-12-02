// src/components/FootnoteRef.js
"use client";

import { useState } from "react";

function FootnoteRef({ number, text }) {
  const [hovered, setHovered] = useState(false);
  const [locked, setLocked] = useState(false);
  const [positionLeft, setPositionLeft] = useState(false);
  const visible = hovered || locked;

  const updatePosition = (event) => {
    const { right } = event.currentTarget.getBoundingClientRect();
    setPositionLeft(window.innerWidth - right < 220);
  };

  const handleClick = (event) => {
    if (!locked) updatePosition(event);
    setLocked(prev => !prev);
  };

  const handleMouseEnter = (event) => {
    if (!locked) updatePosition(event);
    setHovered(true);
  };

  return (
    <span
      className="relative cursor-pointer inline-block"
      onClick={handleClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={() => setHovered(false)}
    >
      <sup
        className={`
          text-xs align-super transition-colors duration-200 select-none
          ${visible ? 'text-black' : 'text-midBlue'}
        `}
      >
        {number}
      </sup>

      {visible && (
<span
  className={`
    absolute top-1/2 -translate-y-1/2 
    bg-gray-900 ${locked ? 'text-lllBlue border border-lllBlue' : 'text-yellow border border-yellow'} 
    rounded-sm text-xs px-3 py-3 shadow-md z-50 
    whitespace-pre-line inline-block text-left leading-normal 
    min-w-[200px] max-w-[220px] break-words overflow-hidden
    ${positionLeft ? 'right-full mr-3' : 'left-full ml-3'}
  `}
>
  {text}
</span>
      )}
    </span>
  );
}

export default FootnoteRef;

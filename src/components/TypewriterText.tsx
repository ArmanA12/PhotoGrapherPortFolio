import React, { useState, useEffect } from "react";

interface TypewriterTextProps {
  text: string;
  delay?: number;
  speed?: number;
  highlight?: 'none' | 'lastWord' | 'full';
}

export const TypewriterText = ({ text, delay = 0, speed = 50, highlight = 'none' }: TypewriterTextProps) => {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let charIndex = 0;
    let timeout: NodeJS.Timeout;

    const type = () => {
      if (charIndex < text.length) {
        setDisplayedText(text.substring(0, charIndex + 1));
        charIndex++;
        timeout = setTimeout(type, speed);
      }
    };

    const startTimeout = setTimeout(type, delay);

    return () => {
      clearTimeout(startTimeout);
      clearTimeout(timeout);
    };
  }, [text, delay, speed]);

  if (highlight === 'none') return <>{displayedText}</>;

  if (highlight === 'full') {
    return (
      <span
        className="bg-red-600/20 px-2 py-0.5 rounded-none inline"
        style={{ boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}
      >
        {displayedText}
      </span>
    );
  }

  // highlight === 'lastWord'
  const lastSpaceIndex = text.lastIndexOf(" ");
  if (lastSpaceIndex === -1) return (
    <span
      className="bg-red-600/20 px-2 py-0.5 rounded-none inline"
      style={{ boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}
    >
      {displayedText}
    </span>
  );

  const mainText = text.substring(0, lastSpaceIndex + 1);
  const displayedMainText = displayedText.substring(0, Math.min(displayedText.length, mainText.length));
  const displayedLastWord = displayedText.substring(Math.min(displayedText.length, mainText.length));

  return (
    <>
      {displayedMainText}
      {displayedLastWord && (
        <span
          className="bg-red-600/30 px-2 py-0.5 rounded-none inline"
          style={{ boxDecorationBreak: 'clone', WebkitBoxDecorationBreak: 'clone' }}
        >
          {displayedLastWord}
        </span>
      )}
    </>
  );
};

export default React.memo(TypewriterText);

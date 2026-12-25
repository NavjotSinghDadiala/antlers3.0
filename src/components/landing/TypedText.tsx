"use client";

import { useEffect, useState } from "react";

interface TypedTextProps {
  strings: string[];
  typeSpeed?: number;
  backSpeed?: number;
  backDelay?: number;
  loop?: boolean;
}

export function TypedText({
  strings,
  typeSpeed = 100,
  backSpeed = 50,
  backDelay = 3000,
  loop = true,
}: TypedTextProps) {
  const [stringIndex, setStringIndex] = useState(0);
  const [charIndex, setCharIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (strings.length === 0) return;
    const currentString = strings[stringIndex] ?? "";

    let delay = isDeleting ? backSpeed : typeSpeed;

    if (!isDeleting && charIndex === currentString.length) {
      if (!loop && stringIndex === strings.length - 1) {
        return;
      }
      delay = backDelay;
    } else if (isDeleting && charIndex === 0) {
      delay = 250;
    }

    const timer = window.setTimeout(() => {
      if (!isDeleting) {
        if (charIndex < currentString.length) {
          setCharIndex((c) => c + 1);
        } else {
          setIsDeleting(true);
        }
      } else if (charIndex > 0) {
        setCharIndex((c) => c - 1);
      } else {
        setIsDeleting(false);
        setStringIndex((idx) => (idx + 1) % strings.length);
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [strings, stringIndex, charIndex, isDeleting, typeSpeed, backSpeed, backDelay, loop]);

  const displayText = (strings[stringIndex] ?? "").slice(0, charIndex);

  return (
    <>
      <span>{displayText}</span>
      <span className="typed-cursor" aria-hidden="true">
        |
      </span>
    </>
  );
}

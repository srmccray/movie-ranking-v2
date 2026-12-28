import { useEffect, useRef, useState, type KeyboardEvent } from "react";

interface UseAutoSaveDateOptions {
  committedDate: string;
  maxDate: string;
  forceCommit?: boolean;
  onCommit: (nextDate: string) => void;
}

export function useAutoSaveDate({
  committedDate,
  maxDate,
  forceCommit = false,
  onCommit,
}: UseAutoSaveDateOptions) {
  const [dateVal, setDateVal] = useState(committedDate);
  const dateTimerRef = useRef<number | null>(null);
  const isTypingDateRef = useRef(false);

  useEffect(() => {
    setDateVal(committedDate);
  }, [committedDate]);

  useEffect(
    () => () => {
      if (dateTimerRef.current !== null) window.clearTimeout(dateTimerRef.current);
    },
    [],
  );

  function isPlausibleDate(val: string): boolean {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(val)) return false;
    const year = Number(val.slice(0, 4));
    return year >= 1888 && val <= maxDate;
  }

  function handleDateChange(nextDate: string) {
    setDateVal(nextDate);
    if (dateTimerRef.current !== null) {
      window.clearTimeout(dateTimerRef.current);
      dateTimerRef.current = null;
    }
    if (!isTypingDateRef.current && isPlausibleDate(nextDate) && nextDate !== committedDate) {
      dateTimerRef.current = window.setTimeout(() => {
        dateTimerRef.current = null;
        onCommit(nextDate);
      }, 120);
    }
  }

  function commitDateOrRevert() {
    isTypingDateRef.current = false;
    if (dateTimerRef.current !== null) {
      window.clearTimeout(dateTimerRef.current);
      dateTimerRef.current = null;
    }
    if (isPlausibleDate(dateVal)) {
      if (dateVal !== committedDate || forceCommit) {
        onCommit(dateVal);
      }
    } else {
      setDateVal(committedDate);
    }
  }

  function handleDateKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") {
      e.preventDefault();
      commitDateOrRevert();
    } else if (/^[0-9]$/.test(e.key) || e.key === "Backspace" || e.key === "Delete") {
      isTypingDateRef.current = true;
    }
  }

  return {
    dateVal,
    handleDateChange,
    handleDateKeyDown,
    commitDateOrRevert,
  };
}

"use client";

import { useEffect, useState, type ChangeEvent, type KeyboardEvent } from "react";
import { useDebouncedCallback } from "use-debounce";

export function useDebouncedSearch(onSearch: (value: string) => void, initialValue = "", delayMs = 1500) {
  const [value, setValue] = useState(initialValue);
  const notify = useDebouncedCallback(onSearch, delayMs);

  useEffect(() => () => notify.cancel(), [notify]);

  function onChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.value;
    // Let the field update now and apply the search after typing stops.
    setValue(next);
    notify(next);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    notify.flush();
  }

  function clear() {
    // Discard queued input so it cannot reappear after a reset.
    notify.cancel();
    setValue("");
    onSearch("");
  }

  function apply(next: string) {
    notify.cancel();
    setValue(next);
    onSearch(next);
  }

  return { value, onChange, onKeyDown, clear, apply };
}

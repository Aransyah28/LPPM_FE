"use client";

import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface KeywordTagInputProps {
  label?: string;
  inputValue: string;
  onInputChange: (value: string) => void;
  tags: string[];
  onAdd: () => void;
  onRemove: (tag: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  className?: string;
  labelClassName?: string;
  buttonClassName?: string;
}

export function KeywordTagInput({
  label = "Kata Kunci",
  inputValue,
  onInputChange,
  tags,
  onAdd,
  onRemove,
  placeholder = "Tulis kata kunci",
  emptyMessage,
  className,
  labelClassName,
  buttonClassName,
}: KeywordTagInputProps) {
  return (
    <div className={cn("space-y-2", className)}>
      <label
        className={cn("text-sm font-medium text-foreground", labelClassName)}
      >
        {label}
      </label>
      <div className="flex gap-2">
        <Input
          type="text"
          placeholder={placeholder}
          value={inputValue}
          onChange={(e) => onInputChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onAdd();
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          onClick={onAdd}
          className={buttonClassName}
        >
          Tambah
        </Button>
      </div>

      {tags.length > 0 ? (
        <div className="flex flex-wrap gap-2 pt-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground"
            >
              {tag}
              <button
                type="button"
                onClick={() => onRemove(tag)}
                className="text-muted-foreground hover:text-destructive"
                aria-label={`Hapus kata kunci ${tag}`}
              >
                <X className="size-3" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        emptyMessage && (
          <p className="text-xs font-normal text-muted-foreground">
            {emptyMessage}
          </p>
        )
      )}
    </div>
  );
}

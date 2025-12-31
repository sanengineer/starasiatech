import * as React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export function Input({ className = "", ...props }: InputProps) {
  return (
    <input
      className={`h-9 w-full rounded-md border border-black/20 bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-black ${className}`}
      {...props}
    />
  );
}

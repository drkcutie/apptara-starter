import type { ReactNode } from "react";

export type NoteCardProps = { title: string; children: ReactNode };

export const maxRetries = 3;

const requestHeaders = { "Content-Type": "application/json" };

export const childProcessEnv = { NODE_ENV: "test" };

export function NoteCard({ title, children }: NoteCardProps) {
  return (
    <article data-retries={maxRetries} data-type={requestHeaders["Content-Type"]}>
      <h2>{title}</h2>
      {children}
    </article>
  );
}

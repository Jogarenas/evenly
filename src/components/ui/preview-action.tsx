"use client";
import type { ReactNode } from "react";
import { Cloud } from "lucide-react";
import { Button, type ButtonProps } from "./button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "./dialog";
export function PreviewAction({
  children,
  title = "A little preview of what’s next",
  description = "This is a sample workspace. This action will be available when the full app is ready; nothing is saved or sent here.",
  ...props
}: ButtonProps & {
  children: ReactNode;
  title?: string;
  description?: string;
}) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button {...props}>{children}</Button>
      </DialogTrigger>
      <DialogContent>
        <span className="feature-icon tone-blue">
          <Cloud size={25} />
        </span>
        <DialogTitle className="dialog-title">{title}</DialogTitle>
        <DialogDescription className="dialog-description">
          {description}
        </DialogDescription>
        <DialogClose asChild>
          <Button className="mt-6">Got it</Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}

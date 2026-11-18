import type { ReactNode } from "react";
import {
  Dialog,
  DialogContent,
  DialogClose,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { X } from "lucide-react";

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className = "",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={`app-dialog ${className}`}
        showCloseButton={false}
      >
        <div className="modal-scroll">
          <DialogClose className="modal-close" aria-label="Close">
            <X size={16} />
          </DialogClose>
          <DialogHeader>
            <span className="eyebrow modal-eyebrow">
              A GOOD NIGHT STARTS HERE
            </span>
            <DialogTitle className="modal-title">{title}</DialogTitle>
            <DialogDescription className="modal-description">
              {description}
            </DialogDescription>
          </DialogHeader>
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}

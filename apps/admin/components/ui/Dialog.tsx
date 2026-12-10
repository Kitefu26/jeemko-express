'use client';

import { ReactNode, forwardRef, useEffect, useRef, useCallback, useState, Fragment } from 'react';
import { createPortal } from 'react-dom';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  children: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
  footer?: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export interface DialogHeaderProps {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export interface DialogContentProps {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export interface DialogFooterProps {
  children: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

const sizeStyles: Record<string, string> = {
  sm: 'max-width: var(--component-dialog-max-width-sm);',
  md: 'max-width: var(--component-dialog-max-width-md);',
  lg: 'max-width: var(--component-dialog-max-width-lg);',
  xl: 'max-width: var(--component-dialog-max-width-xl);',
  full: 'max-width: calc(100% - var(--spacing-xl) * 2);',
};

export const Dialog = forwardRef<HTMLDivElement, DialogProps>(
  (
    {
      open,
      onClose,
      title,
      description,
      children,
      size = 'md',
      showCloseButton = true,
      closeOnOverlayClick = true,
      closeOnEscape = true,
      footer,
      className = '',
      style = {},
    },
    ref,
  ) => {
    const dialogRef = useRef<HTMLDivElement>(null);
    const previousActiveElement = useRef<HTMLElement | null>(null);
    const [isExiting, setIsExiting] = useState(false);

    const handleClose = useCallback(() => {
      setIsExiting(true);
      setTimeout(() => {
        onClose();
        setIsExiting(false);
      }, 200);
    }, [onClose]);

    useEffect(() => {
      if (open) {
        previousActiveElement.current = document.activeElement as HTMLElement;
        document.body.style.overflow = 'hidden';
        dialogRef.current?.focus();
      } else {
        document.body.style.overflow = '';
        previousActiveElement.current?.focus();
      }
      return () => {
        document.body.style.overflow = '';
      };
    }, [open]);

    useEffect(() => {
      if (!open) return;

      const handleKeyDown = (e: KeyboardEvent) => {
        if (closeOnEscape && e.key === 'Escape') {
          handleClose();
        }
        if (e.key === 'Tab') {
          const focusableElements = dialogRef.current?.querySelectorAll(
            'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
          );
          if (!focusableElements || focusableElements.length === 0) return;

          const firstElement = focusableElements[0] as HTMLElement;
          const lastElement = focusableElements[focusableElements.length - 1] as HTMLElement;

          if (e.shiftKey && document.activeElement === firstElement) {
            e.preventDefault();
            lastElement.focus();
          } else if (!e.shiftKey && document.activeElement === lastElement) {
            e.preventDefault();
            firstElement.focus();
          }
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      return () => document.removeEventListener('keydown', handleKeyDown);
    }, [open, closeOnEscape, handleClose]);

    if (!open && !isExiting) return null;

    const portalContent = (
      <Fragment>
        <div
          className="dialog-backdrop"
          style={{
            position: 'fixed',
            inset: 0,
            background: 'var(--color-text) / var(--opacity-backdrop)',
            backdropFilter: 'blur(var(--component-dialog-backdrop-blur))',
            zIndex: 'calc(var(--z-index-modal) - 1)',
            animation: isExiting
              ? 'fade-out var(--motion-duration-fast) var(--motion-easing-accelerate) forwards'
              : 'fade-in var(--motion-duration-normal) var(--motion-easing-decelerate)',
          }}
          onClick={closeOnOverlayClick ? handleClose : undefined}
          aria-hidden="true"
        />
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'dialog-title' : undefined}
          aria-describedby={description ? 'dialog-description' : undefined}
          style={{
            position: 'fixed',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: 'calc(100% - var(--spacing-xl) * 2)',
            maxHeight: 'calc(100% - var(--spacing-xl) * 2)',
            [sizeStyles[size]]: true,
            background: 'var(--color-background)',
            borderRadius: 'var(--component-dialog-radius)',
            boxShadow: 'var(--component-dialog-shadow)',
            zIndex: 'var(--z-index-modal)',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            animation: isExiting
              ? 'slide-down var(--motion-duration-fast) var(--motion-easing-accelerate) forwards'
              : 'slide-up var(--motion-duration-slow) var(--motion-easing-decelerate)',
            ...style,
          }}
          className={className}
        >
          {(title || showCloseButton) && (
            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 'var(--spacing-lg)',
                padding: 'var(--component-dialog-header-padding)',
                borderBottom: '1px solid var(--color-border)',
              }}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                {title && (
                  <h2
                    id="dialog-title"
                    style={{
                      margin: 0,
                      fontSize: 'var(--typography-font-size-xl)',
                      fontWeight: 'var(--typography-font-weight-semibold)',
                      color: 'var(--color-text)',
                      lineHeight: 'var(--typography-line-height-snug)',
                    }}
                  >
                    {title}
                  </h2>
                )}
                {description && (
                  <p
                    id="dialog-description"
                    style={{
                      margin: 'var(--spacing-xs) 0 0',
                      fontSize: 'var(--typography-font-size-sm)',
                      color: 'var(--color-muted)',
                      lineHeight: 'var(--typography-line-height-normal)',
                    }}
                  >
                    {description}
                  </p>
                )}
              </div>
              {showCloseButton && (
                <button
                  type="button"
                  onClick={handleClose}
                  style={{
                    display: 'grid',
                    width: '40px',
                    height: '40px',
                    placeItems: 'center',
                    flexShrink: 0,
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-muted)',
                    background: 'var(--color-surface)',
                    cursor: 'pointer',
                    transition: 'all var(--motion-duration-fast) var(--motion-easing-standard)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = 'var(--color-primary)';
                    e.currentTarget.style.borderColor = 'var(--color-primary-soft)';
                    e.currentTarget.style.background = 'var(--color-background)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'var(--color-muted)';
                    e.currentTarget.style.borderColor = 'var(--color-border)';
                    e.currentTarget.style.background = 'var(--color-surface)';
                  }}
                  aria-label="Fermer"
                >
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>
          )}
          <div
            style={{
              flex: 1,
              overflow: 'auto',
              padding: 'var(--component-dialog-content-padding)',
            }}
          >
            {children}
          </div>
          {footer && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'flex-end',
                gap: 'var(--component-dialog-footer-gap)',
                padding: 'var(--component-dialog-footer-padding)',
                borderTop: '1px solid var(--color-border)',
              }}
            >
              {footer}
            </div>
          )}
        </div>
      </Fragment>
    );

    if (typeof window === 'undefined') return null;

    return createPortal(portalContent, document.body);
  },
);

Dialog.displayName = 'Dialog';

export const DialogHeader = ({ children, className = '', style = {} }: DialogHeaderProps) => (
  <div
    className={className}
    style={{
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: 'var(--spacing-lg)',
      marginBottom: 'var(--spacing-md)',
      ...style,
    }}
  >
    {children}
  </div>
);

export const DialogContent = ({ children, className = '', style = {} }: DialogContentProps) => (
  <div className={className} style={{ ...style }}>{children}</div>
);

export const DialogFooter = ({ children, className = '', style = {} }: DialogFooterProps) => (
  <div
    className={className}
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      gap: 'var(--component-dialog-footer-gap)',
      marginTop: 'var(--spacing-lg)',
      paddingTop: 'var(--spacing-lg)',
      borderTop: '1px solid var(--color-border)',
      ...style,
    }}
  >
    {children}
  </div>
);

export const DialogTrigger = ({ children, dialog }: { children: ReactNode; dialog: ReactNode }) => (
  <>
    {children}
    {dialog}
  </>
);
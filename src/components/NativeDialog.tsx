import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface NativeDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  variant?: 'center' | 'sheet';
  children: React.ReactNode;
}

/**
 * 严格遵循 Modern Web Guidance（dialog / light-dismiss-a-dialog / prevent-page-scroll-under-modal-dialog）：
 * - 使用原生 <dialog> + showModal()，不加多余 role="dialog" 或 aria-modal
 * - 启用 closedby="any" 并对不支持 closedBy 的浏览器提供 pointerdown/pointerup 外部检测回退
 * - 保持可见关闭按钮，通过 close 事件统一同步 React 状态
 */
export const NativeDialog: React.FC<NativeDialogProps> = ({
  open,
  onClose,
  title,
  variant = 'sheet',
  children,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const titleId = useId();
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onCloseRef.current();
    };
    dialog.addEventListener('close', handleClose);

    // 针对尚未支持 closedby 属性的浏览器（如 Safari）提供严格外部坐标点击回退
    const supportsClosedBy = 'closedBy' in HTMLDialogElement.prototype;
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const onPointerDown = (e: PointerEvent) => {
      if (!supportsClosedBy) pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!supportsClosedBy && pressedOutside && isOutside(e) && dialog.open) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, []);

  const closedByAttr = { closedby: 'any' } as Record<string, string>;

  return (
    <dialog
      ref={dialogRef}
      className={`fp-dialog ${variant === 'sheet' ? 'sheet' : ''}`}
      aria-labelledby={titleId}
      {...closedByAttr}
    >
      <div className="fp-dialog-panel">
        <div className="fp-dialog-head">
          <h1 id={titleId} className="fp-dialog-title">
            {title}
          </h1>
          <button
            type="button"
            className="icon-square-btn"
            aria-label="关闭弹窗"
            onClick={() => dialogRef.current?.close()}
          >
            <X size={18} />
          </button>
        </div>
        <div className="fp-dialog-body">{children}</div>
      </div>
    </dialog>
  );
};

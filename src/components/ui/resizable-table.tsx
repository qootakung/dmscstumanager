
import React, { useState, useRef, useCallback } from 'react';
import { cn } from '@/lib/utils';

interface ResizableTableProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

interface ResizableThProps {
  children: React.ReactNode;
  className?: string;
  width?: number;
  onResize?: (width: number) => void;
  isLocked?: boolean;
}

interface ResizableTdProps {
  children?: React.ReactNode;
  className?: string;
  width?: number;
}

export const ResizableTable: React.FC<ResizableTableProps> = ({ children, className, style }) => {
  return (
    <div className="w-full overflow-auto">
      <table className={cn("border-collapse border border-black", !style?.width && "w-full", className)} style={style}>
        {children}
      </table>
    </div>
  );
};

export const ResizableTh: React.FC<ResizableThProps> = ({ 
  children, 
  className, 
  width = 150,
  onResize,
  isLocked = false
}) => {
    const [isResizing, setIsResizing] = useState(false);
  const thRef = useRef<HTMLTableCellElement>(null);
  const startX = useRef(0);
  const startWidth = useRef(0);

  // pointer events ใช้ได้ทั้งเมาส์และนิ้วบนแท็บเล็ต/มือถือ
  const handlePointerDown = useCallback((e: React.PointerEvent) => {
    if (isLocked) return; // ไม่อนุญาตให้ปรับขนาดเมื่อล็อก
    
    e.preventDefault();
    setIsResizing(true);
    startX.current = e.clientX;
    startWidth.current = width;
    
    const handleMouseMove = (e: PointerEvent) => {
      const diff = e.clientX - startX.current;
      const newWidth = Math.max(30, startWidth.current + diff);
      onResize?.(newWidth);
    };

    const handleMouseUp = () => {
      document.removeEventListener('pointercancel', handleMouseUp);
      setIsResizing(false);
      document.removeEventListener('pointermove', handleMouseMove);
      document.removeEventListener('pointerup', handleMouseUp);
    };

    document.addEventListener('pointermove', handleMouseMove);
    document.addEventListener('pointerup', handleMouseUp);
    document.addEventListener('pointercancel', handleMouseUp);
  }, [width, onResize, isLocked]);

  return (
    <th
      ref={thRef}
      className={cn(
        "border border-black px-2 py-1 text-center font-medium bg-gray-100 relative",
        isLocked && "bg-green-50",
        className
      )}
      style={{ width: `${width}px` }}
    >
      {children}
      {!isLocked && (
        <div
          className={cn(
            "absolute right-0 top-0 bottom-0 w-2 touch-none cursor-col-resize hover:bg-blue-500 transition-colors",
            isResizing && "bg-blue-500"
          )}
          onPointerDown={handlePointerDown}
        />
      )}
    </th>
  );
};

export const ResizableTd: React.FC<ResizableTdProps> = ({ 
  children, 
  className,
  width 
}) => {
  return (
    <td
      className={cn("border border-black px-2 py-1", className)}
      style={width ? { width: `${width}px` } : undefined}
    >
      {children}
    </td>
  );
};

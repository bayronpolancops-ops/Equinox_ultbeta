import { useCallback, useEffect, useRef } from 'react';
import type React from 'react';

interface UseLongPressOptions {
  onLongPress: () => void;
  onClick?: () => void;
  delay?: number;
}

/**
 * Permite mantener presionado (ratón o táctil) para mostrar descripciones
 * sin disparar el clic normal al soltar.
 */
export function useLongPress({
  onLongPress,
  onClick,
  delay = 420,
}: UseLongPressOptions) {
  const timerRef = useRef<number | null>(null);
  const triggeredRef = useRef(false);

  const limpiar = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return limpiar;
  }, [limpiar]);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      triggeredRef.current = false;
      limpiar();
      timerRef.current = window.setTimeout(() => {
        triggeredRef.current = true;
        onLongPress();
      }, delay);
    },
    [delay, limpiar, onLongPress]
  );

  const handlePointerEnd = useCallback(() => {
    limpiar();
  }, [limpiar]);

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      if (triggeredRef.current) {
        e.preventDefault();
        e.stopPropagation();
        triggeredRef.current = false;
        return;
      }
      onClick?.();
    },
    [onClick]
  );

  const handleContextMenu = useCallback(
    (e: React.MouseEvent) => {
      if (triggeredRef.current) {
        e.preventDefault();
      }
    },
    []
  );

  return {
    onPointerDown: handlePointerDown,
    onPointerUp: handlePointerEnd,
    onPointerLeave: handlePointerEnd,
    onPointerCancel: handlePointerEnd,
    onClick: handleClick,
    onContextMenu: handleContextMenu,
  };
}

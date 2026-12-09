import { ScrollView, View } from '@tarojs/components';
import Taro from '@tarojs/taro';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MutableRefObject, type ReactNode } from 'react';
import { recipeScrollTop, VirtualRows, type RecipeScrollAnchor } from './virtualRows';

const scrollId = 'catalog-virtual-scroll';
const probeId = 'catalog-virtual-probe';
const buffer = 240;
const isWeb = process.env.TARO_ENV === 'h5';
const initialLayout = { width: 0, height: 520, columns: 1, estimate: 100 };

interface VirtualRecipeListProps<T> {
  items: readonly T[];
  label: string;
  shopping: boolean;
  anchor: MutableRefObject<RecipeScrollAnchor | undefined>;
  restoreScroll: number;
  fadeRows?: boolean;
  footer?: ReactNode;
  renderItem: (item: T) => ReactNode;
  children: ReactNode;
}

export default function VirtualRecipeList<T extends { id: string }>({
  items, label, shopping, anchor, restoreScroll, fadeRows, footer, renderItem, children,
}: VirtualRecipeListProps<T>) {
  const [layout, setLayout] = useState(initialLayout);
  const [frame, setFrame] = useState<{ top: number; scrollTo?: number }>({ top: 0 });
  const liveTop = useRef(0);
  const webViewport = useRef<HTMLDivElement>(null);
  const { width, height, columns, estimate } = layout;
  // Width changes can invalidate measured text wrapping, even when columns stay the same.
  const rows = useMemo(() => new VirtualRows(Math.ceil(items.length / columns), estimate),
    [items, columns, estimate, width]);
  const { start, end } = rows.window(frame.top, height, buffer);
  const previousLayout = useRef({ rows, columns, items });
  const restored = useRef(restoreScroll);

  const moveTo = useCallback((top: number) => {
    liveTop.current = top;
    setFrame((previous) => ({ top, scrollTo: previous.scrollTo === top ? top + 0.01 : top }));
  }, []);

  useLayoutEffect(() => {
    if (restored.current === restoreScroll) return;
    restored.current = restoreScroll;
    const top = recipeScrollTop(rows, columns, items, anchor.current);
    if (top !== undefined) moveTo(top);
  }, [anchor, columns, items, moveTo, restoreScroll, rows]);

  useEffect(() => {
    let active = true;
    function applyLayout(width: number, height: number, columns: number, estimate: number) {
      if (!active || !height || !estimate) return;
      setLayout((current) => current.width === width && current.height === height &&
        current.columns === columns && current.estimate === estimate ? current : { width, height, columns, estimate });
      setFrame((current) => current.top === liveTop.current ? current : { ...current, top: liveTop.current });
    }

    if (isWeb) {
      const viewport = webViewport.current;
      const probe = viewport?.querySelector<HTMLElement>('.catalog-virtual-probe');
      if (!viewport || !probe) return;
      const readLayout = () => {
        const columns = Number(getComputedStyle(viewport).getPropertyValue('--catalog-columns'));
        applyLayout(viewport.clientWidth, viewport.clientHeight, Math.max(1, columns || 1), probe.getBoundingClientRect().height);
      };
      const observer = typeof ResizeObserver !== 'undefined' && new ResizeObserver(readLayout);
      if (observer) { observer.observe(viewport); observer.observe(probe); }
      window.addEventListener('resize', readLayout);
      readLayout();
      return () => { active = false; if (observer) observer.disconnect(); window.removeEventListener('resize', readLayout); };
    }

    const readLayout = () => Taro.nextTick(() => {
      if (!active) return;
      const query = Taro.createSelectorQuery();
      query.select(`#${scrollId}`).boundingClientRect();
      query.select(`#${probeId}`).boundingClientRect();
      query.exec(([viewport, probe]) => {
        if (viewport && probe) applyLayout(viewport.width, viewport.height, Math.max(1, Math.round(probe.width)), probe.height);
      });
    });
    readLayout();

    Taro.onWindowResize?.(readLayout);
    return () => { active = false; Taro.offWindowResize?.(readLayout); };
  }, [shopping]);

  useEffect(() => {
    const previous = previousLayout.current;
    previousLayout.current = { rows, columns, items };
    if (previous.rows === rows || previous.items !== items || !liveTop.current || !rows.count) return;
    const oldRow = previous.rows.rowAt(liveTop.current);
    const nextRow = Math.floor(oldRow * previous.columns / columns);
    const inset = Math.min(liveTop.current - previous.rows.offset(oldRow), rows.offset(nextRow + 1) - rows.offset(nextRow) - 1);
    moveTo(rows.offset(nextRow) + Math.max(0, inset));
  }, [rows, columns, items, moveTo]);

  useEffect(() => {
    if (!width || start === end) return;
    let active = true;
    function measure(rects: { height: number; dataset?: { rowIndex?: string } }[]) {
      const anchor = rows.rowAt(liveTop.current);
      const before = rows.offset(anchor);
      let changed = false;
      for (const rect of rects) {
        const index = Number(rect.dataset?.rowIndex);
        if (rect.height > 0 && rows.measure(index, rect.height)) changed = true;
      }
      if (!changed) return;
      const shift = rows.offset(anchor) - before;
      if (shift) moveTo(Math.max(0, liveTop.current + shift));
      else setFrame((current) => ({ ...current, top: liveTop.current }));
    }

    if (isWeb) {
      const nodes = webViewport.current?.querySelectorAll<HTMLElement>('.catalog-virtual-row');
      if (nodes) measure(Array.from(nodes, (node) => ({
        height: node.getBoundingClientRect().height,
        dataset: { rowIndex: node.dataset.rowIndex },
      })));
      return;
    }

    Taro.nextTick(() => {
      if (!active) return;
      Taro.createSelectorQuery().selectAll(`#${scrollId} .catalog-virtual-row`).boundingClientRect((rects) => {
        if (active && Array.isArray(rects)) measure(rects);
      }).exec();
    });
    return () => { active = false; };
  }, [rows, start, end, width, moveTo]);

  useLayoutEffect(() => {
    if (!isWeb || frame.scrollTo === undefined) return;
    const viewport = webViewport.current;
    if (viewport) viewport.scrollTop = frame.scrollTo;
  }, [frame.scrollTo]);

  function onScroll(scrollTop: number) {
    const top = Math.max(0, scrollTop);
    liveTop.current = top;
    const row = rows.rowAt(top);
    const item = items[row * columns];
    anchor.current = item ? { id: item.id, inset: top - rows.offset(row) } : undefined;
    const next = rows.window(top, height, buffer);
    setFrame((current) => {
      const previous = rows.window(current.top, height, buffer);
      return previous.start === next.start && previous.end === next.end ? current : { ...current, top };
    });
  }

  const content = (
    <>
      <View id={probeId} className="catalog-virtual-probe" ariaHidden />
      {items.length ? (
        <View className="catalog-card-list" style={{ height: `${rows.offset(rows.count)}px` }} ariaRole="list">
          <View className="catalog-virtual-window" style={{ top: `${rows.offset(start)}px` }} ariaRole="presentation">
            {Array.from({ length: end - start }, (_, slot) => {
              const index = start + slot;
              const first = index * columns;
              return (
                <View className={`catalog-virtual-row${index === 0 ? ' catalog-virtual-row--first' : ''}${fadeRows ? ' catalog-virtual-row--fade' : ''}`}
                  data-row-index={index} ariaRole="presentation" key={items[first].id}>
                  {items.slice(first, first + columns).map(renderItem)}
                </View>
              );
            })}
          </View>
        </View>
      ) : children}
      {footer}
    </>
  );

  // Keep the native browser scroll container stable when the rendered window changes.
  return isWeb ? (
    <div id={scrollId} ref={webViewport} className="catalog-results-scroll catalog-results-scroll--web beui-scrollbar"
      role="region" aria-label={label} tabIndex={0} onScroll={(event) => onScroll(event.currentTarget.scrollTop)}>
      {content}
    </div>
  ) : (
    <ScrollView id={scrollId} className="catalog-results-scroll beui-scrollbar" scrollY
      scrollTop={frame.scrollTo} onScroll={({ detail }) => onScroll(detail.scrollTop)} ariaRole="region" ariaLabel={label}>
      {content}
    </ScrollView>
  );
}

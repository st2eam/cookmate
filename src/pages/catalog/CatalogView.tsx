import { useReduceMotion } from '../../components/beui/motion';
import { Image, PageMeta, Text, View } from '@tarojs/components';
import Taro, { useDidHide, useDidShow } from '@tarojs/taro';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import BottomSheet from '../../components/beui/BottomSheet';
import ButtonBase from '../../components/beui/ButtonBase';
import Icon from '../../components/beui/Icon';
import Input from '../../components/beui/Input';
import Tabs from '../../components/beui/Tabs';
import { useStudioTheme } from '../../features/journal/model';
import { createCatalog, type CatalogData } from '../../features/recipes/catalog';
import { takeCatalogIntent } from '../../features/recipes/navigation';
import { openRecipeEntry } from '../../features/recipes/routes';
import { getShoppingList, validShoppingSelection } from '../../features/recipes/shopping';
import { useRecipeResource } from '../../features/recipes/useRecipeResource';
import ShoppingList from './ShoppingList';
import VirtualRecipeList from './VirtualRecipeList';
import type { RecipeScrollAnchor } from './virtualRows';
import './index.css';

const storageKey = 'cookmate.shopping.selection.v1';
const removalKey = 'cookmate.shopping.removed.v1';
const lastRecommendationsKey = 'cookmate.recipes.last-recommendations.v1';
const recommendedCategory = 'recommended';

function restoreLastRecommendations() {
  try {
    const saved: unknown = Taro.getStorageSync(lastRecommendationsKey);
    if (Array.isArray(saved)) return saved.filter((id): id is string => typeof id === 'string');
  } catch {
    // Recommendations can still be drawn without device storage.
  }
  return [];
}

function restoreSelection() {
  try {
    return validShoppingSelection(Taro.getStorageSync(storageKey));
  } catch {
    return [];
  }
}

export type RemovedDish = { id: string; index: number };

function readRemovedDishes(): RemovedDish[] {
  try {
    const saved: unknown = Taro.getStorageSync(removalKey);
    return Array.isArray(saved) ? saved.filter((entry) =>
      entry && typeof entry.id === 'string' && Number.isInteger(entry.index) && entry.index >= 0) : [];
  } catch {
    return [];
  }
}

interface RecipeCardProps {
  id: string;
  name: string;
  description?: string;
  imageUrl?: string;
  selected: boolean;
  onSelect: (id: string) => void;
  onDetails: (id: string) => void;
}

const RecipeCard = memo(function RecipeCard({ id, name, description, imageUrl, selected, onSelect, onDetails }: RecipeCardProps) {
  const [failedImage, setFailedImage] = useState<string>();
  const showImage = imageUrl && imageUrl !== failedImage;
  return (
    <View className={`catalog-card${selected ? ' catalog-card--selected' : ''}`} ariaRole="listitem">
      <ButtonBase variant="row" label={`查看${name}详情`} onClick={() => onDetails(id)}>
        <View className="catalog-card-media" ariaHidden>
          {showImage ? (
            <Image className="catalog-card-image" src={imageUrl} mode="aspectFill" lazyLoad webp
              onError={() => setFailedImage(imageUrl)} />
          ) : <Icon name="chef-hat" size={26} />}
        </View>
        <View className="catalog-card-copy">
          <Text className="catalog-recipe-name">{name}</Text>
          {description ? <Text className="catalog-card-subtitle">{description}</Text> : null}
        </View>
      </ButtonBase>
      <View className="catalog-card-action">
        <ButtonBase variant="ghost" pressed={selected}
          label={selected ? `从食材清单移除${name}` : `将${name}加入食材清单`} onClick={() => onSelect(id)}>
          <View className="catalog-card-toggle">
            <Icon name={selected ? 'check' : 'plus-inverse'} size={16} />
          </View>
        </ButtonBase>
      </View>
    </View>
  );
});

export default function CatalogView({ embedded = false } = {}) {
  const theme = useStudioTheme();
  const reduceMotion = useReduceMotion();
  const [categoryId, setCategoryId] = useState(recommendedCategory);
  const [keyword, setKeyword] = useState('');
  const [query, setQuery] = useState('');
  const [classesOpen, setClassesOpen] = useState(false);
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [wide, setWide] = useState(() => Taro.getWindowInfo().windowWidth >= 768);
  const anchor = useRef<RecipeScrollAnchor>();
  const returning = useRef(false);
  const [restoreScroll, setRestoreScroll] = useState(0);
  const [recommendations, setRecommendations] = useState<CatalogData['recipes']>([]);
  const previousRecommendationIds = useRef<string[]>();
  const [selected, setSelected] = useState(restoreSelection);
  const [removed, setRemoved] = useState(readRemovedDishes);
  const [undo, setUndo] = useState<string>();
  const [sheetOpen, setSheetOpen] = useState(false);
  const [pageVisible, setPageVisible] = useState(true);
  const { result: catalogResult, retry: retryCatalog } = useRecipeResource('catalog');
  const catalogData = catalogResult.status === 'ready' ? catalogResult.data : undefined;
  const catalog = useMemo(() => catalogData && createCatalog(catalogData), [catalogData]);
  const categories = useMemo(() => [
    { id: recommendedCategory, name: '今日推荐' },
    { id: '', name: '全部菜谱' },
    ...(catalog?.categories ?? []),
  ], [catalog]);
  const searching = Boolean(query.trim());
  const recommended = categoryId === recommendedCategory;
  const showingRecommendations = recommended && !searching;
  const matches = useMemo(() => catalog?.searchRecipes({ categoryId: recommended ? undefined : categoryId, keyword: query }) ?? [],
    [catalog, categoryId, query, recommended]);
  const results = showingRecommendations ? recommendations : matches;
  const canChangeRecommendations = showingRecommendations && (catalogData?.recipes.length ?? 0) > results.length;
  const sectionTitle = searching && (recommended || !categoryId)
    ? '搜索结果'
    : categories.find(({ id }) => id === categoryId)?.name ?? '全部菜谱';
  const hasSelection = selected.some((id) => catalog?.namesById.has(id));
  const { result: shoppingResult, retry: retryShopping } = useRecipeResource('shopping', '', hasSelection);
  const shoppingEntries = shoppingResult.status === 'ready' ? shoppingResult.data.entries : undefined;
  const shopping = useMemo(() =>
    catalog && getShoppingList(selected, catalog.namesById, shoppingEntries, catalog.ingredientNamesById),
  [selected, catalog, shoppingEntries]);
  const sheetVisible = pageVisible && sheetOpen;
  const panelVisible = wide && sheetVisible;
  const selectedIds = useMemo(() => new Set(selected), [selected]);
  const recent = removed.flatMap((entry) => {
    const name = catalog?.namesById.get(entry.id);
    return name && !selectedIds.has(entry.id) ? [{ ...entry, name }] : [];
  });

  useEffect(() => {
    const resize = () => {
      const nextWide = Taro.getWindowInfo().windowWidth >= 768;
      setWide(nextWide);
      if (nextWide) setClassesOpen(false);
    };
    if (process.env.TARO_ENV === 'h5') {
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }
    Taro.onWindowResize(resize);
    return () => Taro.offWindowResize(resize);
  }, []);

  useEffect(() => {
    if (keyword === query) return;
    const timer = setTimeout(() => setQuery(keyword), 120);
    return () => clearTimeout(timer);
  }, [keyword, query]);

  useEffect(() => {
    if (catalogResult.status !== 'loading') {
      setShowSkeleton(false);
      return;
    }
    const timer = setTimeout(() => setShowSkeleton(true), 150);
    return () => clearTimeout(timer);
  }, [catalogResult.status]);

  function commitQuery(value: string) {
    setKeyword(value);
    setQuery(value);
  }

  function selectCategory(id: string) {
    setCategoryId(id);
    setQuery(keyword);
    setClassesOpen(false);
  }

  const drawRecommendations = useCallback(() => {
    if (!catalog) return;
    const next = catalog.recommendRecipes(previousRecommendationIds.current ?? restoreLastRecommendations());
    const ids = next.map(({ id }) => id);
    previousRecommendationIds.current = ids;
    setRecommendations(next);
    try {
      Taro.setStorageSync(lastRecommendationsKey, ids);
    } catch {
      // The last draw is still available in memory for this visit.
    }
  }, [catalog]);

  // The first page-show can happen before the catalog finishes loading.
  useLayoutEffect(drawRecommendations, [drawRecommendations]);
  const show = () => {
    setPageVisible(true);
    const intent = takeCatalogIntent();
    if (intent?.keyword) {
      setCategoryId('');
      commitQuery(intent.keyword);
    }
    if (intent?.recipeId) {
      const id = intent.recipeId;
      setSelected((current) => current.includes(id) ? current : [...current, id]);
      setSheetOpen(true);
    }
    if (returning.current && !intent) {
      returning.current = false;
      setRestoreScroll((count) => count + 1);
    } else {
      returning.current = false;
      drawRecommendations();
    }
  };
  useDidShow(show);
  useEffect(() => { if (embedded) show(); }, [embedded]);
  useDidHide(() => setPageVisible(false));

  useEffect(() => {
    try {
      Taro.setStorageSync(storageKey, selected);
    } catch {
      // React state still holds the selection for this visit.
    }
  }, [selected]);

  useEffect(() => {
    try { Taro.setStorageSync(removalKey, removed); } catch { /* Keep recent removals for the current visit. */ }
  }, [removed]);

  function toggleRecipe(id: string) {
    if (selectedIds.has(id)) {
      removeRecipe(id);
    } else {
      setSelected((current) => current.includes(id) ? current : [...current, id]);
    }
  }

  function removeRecipe(id: string) {
    const index = selected.indexOf(id);
    if (index < 0) return;
    setRemoved((current) => [{ id, index }, ...current.filter((entry) => entry.id !== id)].slice(0, 30));
    setUndo(id);
    setSelected((current) => current.filter((recipeId) => recipeId !== id));
  }

  function restoreRecipe(id: string) {
    const entry = removed.find((dish) => dish.id === id);
    if (!entry) return;
    setSelected((current) => {
      if (current.includes(id)) return current;
      const next = [...current];
      next.splice(entry.index, 0, id);
      return next;
    });
    setRemoved((current) => current.filter((dish) => dish.id !== id));
    setUndo((current) => current === id ? undefined : current);
  }

  async function openEntry(id: string) {
    returning.current = true;
    setPageVisible(false);
    if (!await openRecipeEntry(id)) {
      returning.current = false;
      setPageVisible(true);
    }
  }

  return (
    <>
      {process.env.TARO_ENV === 'weapp' ? <PageMeta pageStyle="overflow: hidden;" /> : null}
      <View className={`cookmate-surface${reduceMotion ? ' cookmate-reduce-motion' : ''} catalog-page journal-theme--${theme}${embedded ? ' catalog-page--embedded' : ''}${panelVisible ? ' catalog-page--with-panel' : ''}`}>
        <View className={`catalog${(hasSelection || recent.length) && !panelVisible ? ' catalog--shopping' : ''}${undo && !sheetVisible ? ' catalog--undo' : ''}`}
          ariaHidden={process.env.TARO_ENV === 'weapp' && (classesOpen || sheetVisible && !wide)}>
          <View className="catalog-header">
            {!embedded ? <Text className="catalog-title" ariaRole="heading">今天吃什么</Text> : null}
            {catalogResult.status === 'ready' && catalogResult.offline ? <View className="catalog-offline">
              <Text ariaRole="status">正在使用离线目录</Text>
              <ButtonBase variant="link" onClick={retryCatalog}>重试</ButtonBase>
            </View> : null}
            <Input value={keyword} placeholder="搜索菜名或食材" onChange={setKeyword} onCommit={commitQuery} />
          </View>

          {!catalog ? (
            catalogResult.status === 'error' ? (
              <View className="catalog-empty">
                <Text className="catalog-state-title" ariaRole="status">菜谱暂时没加载出来</Text>
                <ButtonBase onClick={retryCatalog}>重新加载</ButtonBase>
              </View>
            ) : showSkeleton ? (
              <View className="catalog-skeleton" ariaRole="status" ariaLabel="正在加载菜谱">
                {[0, 1, 2].map((row) => <View key={row} className="catalog-skeleton__row" ariaHidden />)}
              </View>
            ) : null
          ) : (
            <View className="catalog-menu">
              {wide ? <View className="catalog-categories">
                <Tabs orientation="vertical" label="菜谱分类" value={categoryId}
                  items={categories} onChange={selectCategory} />
              </View> : null}
              <View className={`catalog-results${showingRecommendations ? ' catalog-results--recommendations' : ''}`}>
                {!wide && !showingRecommendations ? (
                  <View className="catalog-class-control">
                    <ButtonBase variant="ghost" expanded={classesOpen} onClick={() => setClassesOpen(true)}>
                      {recommended || !categoryId ? '全部分类' : sectionTitle}
                    </ButtonBase>
                  </View>
                ) : null}
                <View className={`catalog-results-head${canChangeRecommendations ? ' catalog-results-head--recommendations' : ''}`}>
                  <Text className="catalog-section-title" ariaRole="heading">{sectionTitle}</Text>
                  {canChangeRecommendations ? (
                    <ButtonBase variant="ghost" onClick={drawRecommendations}>换一换</ButtonBase>
                  ) : <Text className="catalog-count" ariaRole="status">{results.length} 道</Text>}
                </View>
                <VirtualRecipeList key={`${categoryId}:${query}`} label={`${sectionTitle}菜品列表`}
                  items={results} shopping={hasSelection} anchor={anchor} restoreScroll={restoreScroll}
                  fadeRows={showingRecommendations}
                  footer={showingRecommendations && !wide ? (
                    <View className="catalog-browse">
                      <ButtonBase variant="outline" onClick={() => selectCategory('')}>全部菜谱</ButtonBase>
                    </View>
                  ) : undefined}
                  renderItem={({ id, name, description, imageUrl, ingredientNames }) => (
                    <RecipeCard
                      key={id}
                      id={id}
                      name={catalog.namesById.get(id) ?? name}
                      imageUrl={imageUrl}
                      description={description ?? ingredientNames.slice(0, 3).join('、')}
                      selected={selectedIds.has(id)}
                      onSelect={toggleRecipe}
                      onDetails={openEntry}
                    />
                  )}>
                  <View className="catalog-empty">
                    <Text className="catalog-state-title" ariaRole="status">
                      {searching ? `没找到与「${query.trim()}」匹配的菜` : '这个分类暂时没有菜谱'}
                    </Text>
                    {searching ? <ButtonBase onClick={() => commitQuery('')}>清空搜索词</ButtonBase> : null}
                    {categoryId && !recommended ? <ButtonBase variant="ghost" onClick={() => selectCategory('')}>查看全部分类</ButtonBase> : null}
                  </View>
                </VirtualRecipeList>
              </View>
            </View>
          )}
        </View>

        {shopping && (
          <ShoppingList
            list={shopping}
            ingredientsStatus={shoppingResult.status}
            open={sheetVisible}
            inline={panelVisible}
            onOpenChange={setSheetOpen}
            onRemove={removeRecipe}
            onOpenEntry={(id) => void openEntry(id)}
            onRetry={retryShopping}
            recent={recent}
            undo={undo}
            onUndo={restoreRecipe}
            onDismissUndo={() => setUndo(undefined)}
          />
        )}
        <BottomSheet title="菜谱分类" open={classesOpen} onOpenChange={setClassesOpen} dragToDismiss>
          <View className="catalog-class-options">
            {categories.map(({ id, name }) => (
              <ButtonBase key={id} variant="row" pressed={categoryId === id || recommended && id === '' && searching}
                onClick={() => selectCategory(id)}>{name}</ButtonBase>
            ))}
          </View>
        </BottomSheet>
      </View>
    </>
  );
}

import { Image, PageMeta, Text, View } from '@tarojs/components';
import Taro, { useDidHide, useDidShow } from '@tarojs/taro';
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import chefHat from '../../assets/tab-chef-hat.png';
import ButtonBase from '../../components/beui/ButtonBase';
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
import './index.css';

const storageKey = 'cookmate.shopping.selection.v1';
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
          ) : <Image className="catalog-card-placeholder" src={chefHat} mode="aspectFit" />}
        </View>
        <View className="catalog-card-copy">
          <Text className="catalog-recipe-name">{name}</Text>
          {description ? <Text className="catalog-card-subtitle">{description}</Text> : null}
        </View>
      </ButtonBase>
      <View className="catalog-card-action">
        <ButtonBase variant="ghost" pressed={selected}
          label={selected ? `从食材清单移除${name}` : `将${name}加入食材清单`} onClick={() => onSelect(id)}>
          <View className="catalog-card-toggle" ariaHidden />
        </ButtonBase>
      </View>
    </View>
  );
});

export default function CatalogPage({ embedded = false } = {}) {
  const theme = useStudioTheme();
  const [categoryId, setCategoryId] = useState(recommendedCategory);
  const [keyword, setKeyword] = useState('');
  const [recommendations, setRecommendations] = useState<CatalogData['recipes']>([]);
  const previousRecommendationIds = useRef<string[]>();
  const [selected, setSelected] = useState(restoreSelection);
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
  const searching = Boolean(keyword.trim());
  const recommended = categoryId === recommendedCategory;
  const showingRecommendations = recommended && !searching;
  const results = useMemo(() => {
    if (showingRecommendations) return recommendations;
    return catalog?.searchRecipes({ categoryId: recommended ? undefined : categoryId, keyword }) ?? [];
  }, [catalog, categoryId, keyword, recommended, recommendations, showingRecommendations]);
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
  const selectedIds = useMemo(() => new Set(selected), [selected]);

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
      setKeyword(intent.keyword);
    }
    if (intent?.recipeId) {
      const id = intent.recipeId;
      setSelected((current) => current.includes(id) ? current : [...current, id]);
      setSheetOpen(true);
    }
    drawRecommendations();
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

  function toggleRecipe(id: string) {
    if (selectedIds.has(id)) {
      removeRecipe(id);
    } else {
      setSelected((current) => current.includes(id) ? current : [...current, id]);
    }
  }

  function removeRecipe(id: string) {
    setSelected((current) => current.filter((recipeId) => recipeId !== id));
  }

  async function openEntry(id: string) {
    setPageVisible(false);
    if (!await openRecipeEntry(id)) setPageVisible(true);
  }

  return (
    <>
      {process.env.TARO_ENV === 'weapp' ? <PageMeta pageStyle="overflow: hidden;" /> : null}
      <View className={`cookmate-surface catalog-page journal-theme--${theme}${embedded ? ' catalog-page--embedded' : ''}`}>
        <View className={`catalog${hasSelection ? ' catalog--shopping' : ''}`} ariaHidden={process.env.TARO_ENV === 'weapp' && sheetVisible}>
          <View className="catalog-header">
            {!embedded ? <Text className="catalog-title" ariaRole="heading">今天吃什么</Text> : null}
            {catalogResult.status === 'ready' && catalogResult.offline ? <View className="catalog-offline">
              <Text ariaRole="status">正在使用离线目录</Text>
              <ButtonBase variant="link" onClick={retryCatalog}>重试</ButtonBase>
            </View> : null}
            <Input value={keyword} placeholder="搜索菜名或食材" onChange={setKeyword} />
          </View>

          {!catalog ? (
            <View className="catalog-empty">
              <Text className="catalog-state-title" ariaRole="status">
                {catalogResult.status === 'error' ? '菜谱暂时没加载出来' : '正在加载菜谱…'}
              </Text>
              {catalogResult.status === 'error' && <ButtonBase onClick={retryCatalog}>重新加载</ButtonBase>}
            </View>
          ) : (
            <View className="catalog-menu">
              <View className="catalog-categories">
                <Tabs orientation="vertical" label="菜谱分类" value={categoryId}
                  items={categories} onChange={setCategoryId} />
              </View>
              <View className={`catalog-results${showingRecommendations ? ' catalog-results--recommendations' : ''}`}>
                <View className={`catalog-results-head${canChangeRecommendations ? ' catalog-results-head--recommendations' : ''}`}>
                  <Text className="catalog-section-title" ariaRole="heading">{sectionTitle}</Text>
                  {canChangeRecommendations ? (
                    <ButtonBase onClick={drawRecommendations}>换一换</ButtonBase>
                  ) : <Text className="catalog-count" ariaRole="status">{results.length} 道</Text>}
                </View>
                <VirtualRecipeList key={`${categoryId}:${keyword}:${showingRecommendations ? recommendations.map(({ id }) => id).join(',') : ''}`} label={`${sectionTitle}菜品列表`}
                  items={results} shopping={hasSelection}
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
                      {searching ? `没找到与「${keyword.trim()}」匹配的菜` : '这个分类暂时没有菜谱'}
                    </Text>
                    {searching ? <ButtonBase onClick={() => setKeyword('')}>清空搜索词</ButtonBase> : null}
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
            onOpenChange={setSheetOpen}
            onRemove={removeRecipe}
            onOpenEntry={(id) => void openEntry(id)}
            onRetry={retryShopping}
          />
        )}
      </View>
    </>
  );
}

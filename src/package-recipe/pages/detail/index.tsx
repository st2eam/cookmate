import { useReduceMotion } from '../../../components/beui/motion';
import { Image, ScrollView, Swiper, SwiperItem, Text, View } from '@tarojs/components';
import Taro, { useDidShow, useRouter, useShareAppMessage } from '@tarojs/taro';
import { Fragment, useState, type ReactNode } from 'react';
import BottomSheet from '../../../components/beui/BottomSheet';
import ButtonBase from '../../../components/beui/ButtonBase';
import { openRecipeEntry } from '../../../features/recipes/routes';
import { useStudioTheme } from '../../../features/journal/model';
import { openCatalog, scheduleRecipe } from '../../../features/recipes/navigation';
import { webRoot } from '../../../features/together/household';
import { readLocal } from '../../../features/together/local';
import { useRecipeResource } from '../../../features/recipes/useRecipeResource';
import type { CookingCardsData, Entry, EntryImage, EntryLink, EntrySection } from '../../entries';
import './index.css';

function LinkedText({ text, links }: { text: string; links?: EntryLink[] }) {
  const parts: ReactNode[] = [];
  let offset = 0;

  for (const { label, targetId } of links ?? []) {
    if (!label || !targetId) continue;
    const start = text.indexOf(label, offset);
    if (start === -1) continue;
    if (start > offset) parts.push(<Text key={offset}>{text.slice(offset, start)}</Text>);
    parts.push(
      <ButtonBase key={`link-${start}`} variant="link" onClick={() => void openRecipeEntry(targetId)}>
        <Text>{label}</Text>
      </ButtonBase>,
    );
    offset = start + label.length;
  }

  if (offset < text.length) parts.push(<Text key={offset}>{text.slice(offset)}</Text>);
  return <>{parts}</>;
}

function RecipeFigure({ url, caption }: EntryImage) {
  const [failed, setFailed] = useState(false);
  const [imageWidth, setImageWidth] = useState<number>();

  return (
    <View className="detail-figure">
      {failed ? (
        <Text className="detail-image-fallback">图片暂时未能加载</Text>
      ) : process.env.TARO_ENV === 'h5' ? (
        <img className="detail-image" src={url} alt="" loading="lazy" onError={() => setFailed(true)} />
      ) : (
        <Image className="detail-image" src={url} mode="widthFix" lazyLoad webp ariaHidden
          style={{ width: `${imageWidth ?? 1}px`, opacity: imageWidth === undefined ? 0 : 1 }}
          onLoad={({ detail }) => {
            const width = Number(detail.width);
            if (Number.isFinite(width) && width > 0) setImageWidth(width);
            else setFailed(true);
          }}
          onError={() => setFailed(true)} />
      )}
      <Text className="detail-image-caption">{caption}</Text>
    </View>
  );
}

function Figures({ images }: { images?: EntryImage[] }) {
  return <>{images?.map((image, index) => <RecipeFigure key={`${image.url}-${index}`} {...image} />)}</>;
}

function SectionBlocks({ section: { blocks, images } }: { section: EntrySection }) {
  const placedImages = new Map<number, EntryImage[]>();
  for (const image of images ?? []) {
    const nearby = placedImages.get(image.beforeBlock) ?? [];
    nearby.push(image);
    placedImages.set(image.beforeBlock, nearby);
  }

  function renderBlock(block: EntrySection['blocks'][number]) {
    if (block.type === 'text') {
      return <View className="detail-paragraph"><LinkedText {...block} /></View>;
    }

    if (block.type === 'table') {
      return (
        <ScrollView scrollX className="detail-table-scroll beui-scrollbar">
          <View className="detail-table" ariaRole="table">
            {[block.columns, ...block.rows].map((row, rowIndex) => (
              <View className="detail-table-row" ariaRole="row" key={rowIndex}>
                {row.map((cell, columnIndex) => (
                  <Text className="detail-table-cell" ariaRole={rowIndex === 0 ? 'columnheader' : 'cell'} key={columnIndex}>
                    {cell}
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      );
    }

    const items = block.items.filter(({ text, images: itemImages }) => text.trim() || itemImages?.length);
    if (items.length === 0) return null;
    const baseDepth = Math.min(...items.map(({ depth }) => depth));
    const numbers: number[] = [];
    return (
      <View className="detail-list" ariaRole="list">
        {items.map((item, itemIndex) => {
          const depth = item.depth - baseDepth;
          numbers.length = depth + 1;
          numbers[depth] = (numbers[depth] ?? 0) + 1;
          const amountBasis = item.amountBasis && item.amountBasis !== '工艺用量' ? item.amountBasis : undefined;
          return (
            <View
              className="detail-list-row"
              style={depth ? { paddingLeft: Taro.pxTransform(28 * depth) } : undefined}
              ariaRole="listitem"
              key={itemIndex}
            >
              {block.ordered
                ? <Text className="detail-list-number">{numbers[depth]}.</Text>
                : <View className="detail-list-dot" ariaHidden />}
              <View className="detail-list-content">
                <LinkedText {...item} />
                {item.amount ? <Text className="cooking-ingredient-amount">　{item.amount}</Text> : null}
                {amountBasis && amountBasis !== items[itemIndex - 1]?.amountBasis
                  ? <Text className="cooking-ingredient-basis">{amountBasis.replace(/^\d+[.．]\s*/, '')}</Text> : null}
                <Figures images={item.images} />
              </View>
            </View>
          );
        })}
      </View>
    );
  }

  return (
    <>
      {blocks.map((block, index) => (
        <Fragment key={index}>
          <Figures images={placedImages.get(index)} />
          {renderBlock(block)}
        </Fragment>
      ))}
      <Figures images={placedImages.get(blocks.length)} />
    </>
  );
}

function Sections({ sections, hideIngredientHeading = false }: { sections: EntrySection[]; hideIngredientHeading?: boolean }) {
  return <>{sections.map((section, index) => {
    const previous = sections[index - 1];
    const changedAt = section.headings.findIndex((heading, level) => heading !== previous?.headings[level]);
    const headings = changedAt === -1 ? [] : section.headings.slice(changedAt);

    return (
      <View className="detail-section" key={index}>
        {headings.map((heading, level) => hideIngredientHeading && changedAt + level === 0 &&
          /^(配料|原料)[：:]?$/.test(heading) ? null : (
          <Text className={`detail-heading${changedAt + level > 0 ? ' detail-heading--nested' : ''}`} ariaRole="heading" key={level}>
            {heading.replace(/[：:]$/, '')}
          </Text>
        ))}
        <SectionBlocks section={section} />
      </View>
    );
  })}</>;
}

function RecipeSource({ source }: Pick<Entry, 'source'>) {
  return (
    <View className="detail-source">
      <Text className="detail-heading" ariaRole="heading">来源</Text>
      <Text className="detail-muted" userSelect>CookLikeHOC · {source.path}</Text>
    </View>
  );
}

function CookingIngredients({ sections, inSheet = false }: { sections: EntrySection[]; inSheet?: boolean }) {
  if (sections.length) return <Sections sections={sections} hideIngredientHeading={inSheet} />;
  return (
    <View className="detail-section">
      {inSheet ? null : <Text className="detail-heading" ariaRole="heading">配料</Text>}
      <Text className="detail-muted">来源未公布配料。</Text>
    </View>
  );
}

function CardImage({ url, caption, description, load, cover = false }: EntryImage & { description: string; load: boolean; cover?: boolean }) {
  const [failed, setFailed] = useState(false);
  return (
    <View className="cooking-figure">
      <View className={`cooking-image-frame${cover ? ' cooking-image-frame--cover' : ''}`}>
        {failed ? (
          <Text className="detail-muted" ariaRole="status">图片暂时未能加载</Text>
        ) : load ? (
          process.env.TARO_ENV === 'h5'
            ? <img className="cooking-image" src={url} alt={description} draggable={false} onError={() => setFailed(true)} />
            : <Image className="cooking-image" src={url} mode={cover ? 'aspectFill' : 'aspectFit'} webp
              ariaLabel={description} onError={() => setFailed(true)} />
        ) : null}
      </View>
      {failed ? null : <Text className="cooking-caption">{caption}</Text>}
    </View>
  );
}

function CardScroll({ active, children }: { active: boolean; children: ReactNode }) {
  const className = `cooking-scroll beui-scrollbar${active ? ' cooking-scroll--active' : ''}`;
  if (process.env.TARO_ENV === 'h5') {
    return (
      <div className={className} aria-hidden={!active}
        ref={(node) => { if (node) node.inert = !active; }}>
        {children}
      </div>
    );
  }
  return <ScrollView className={className} scrollY ariaHidden={!active}>{children}</ScrollView>;
}

function CookingCards({ entry, data: { cover, steps, ingredientSections } }: { entry: Entry; data: CookingCardsData }) {
  const [page, setPage] = useState(0);
  const [panel, setPanel] = useState<'ingredients' | 'details' | null>(null);
  const ingredients = ingredientSections ?? entry.sections.filter(({ kind }) => kind === 'ingredients');
  const details = entry.sections.flatMap((section) => {
    if (section.kind === 'ingredients') return [];
    const images = section.images?.filter(({ url }) => url !== cover.url);
    if (section.kind === 'method') {
      return images?.length ? [{ ...section, blocks: [], images: images.map((image) => ({ ...image, beforeBlock: 0 })) }] : [];
    }
    return section.blocks.length || images?.length ? [{ ...section, images }] : [];
  });
  const onCover = page === 0;
  const isLast = page === steps.length;

  return (
    <>
      {!onCover ? (
        <View className="cooking-progress">
          <Text className="cooking-step-number" ariaRole="status">第 {page} 步 / 共 {steps.length} 步</Text>
        </View>
      ) : null}
      <Swiper className="cooking-swiper" current={page} duration={0}
        onChange={({ detail }) => setPage(detail.current)}>
        <SwiperItem>
          <CardScroll active={onCover}>
            <View className="cooking-spread">
              <CardImage {...cover} description={`${entry.name}成品`} load={page < 2} cover />
              <View className="cooking-intro">
                <View className="detail-title cooking-title" ariaRole="heading">
                  <LinkedText text={entry.name} links={entry.titleLinks} />
                </View>
                <View className="detail-actions">
                  <ButtonBase onClick={() => { void scheduleRecipe(entry); }}>安排这道菜</ButtonBase>
                  <RecipeShare entry={entry} />
                </View>
                <CookingIngredients sections={ingredients} />
              </View>
            </View>
          </CardScroll>
        </SwiperItem>
        {steps.map(({ image, stage, ...step }, index) => {
          const number = index + 1;
          return (
            <SwiperItem key={image.url}>
              <CardScroll active={page === number}>
                <View className="cooking-spread">
                  <CardImage {...image} load={Math.abs(number - page) <= 1} />
                  <View className="cooking-intro">
                    <View className="cooking-step-text">
                      {stage ? <Text className="cooking-step-stage">{stage}</Text> : null}
                      <LinkedText {...step} />
                    </View>
                  </View>
                </View>
              </CardScroll>
            </SwiperItem>
          );
        })}
      </Swiper>
      <View className="cooking-controls">
        {onCover ? (
          <ButtonBase variant="ghost" onClick={() => setPanel('details')}>菜谱资料</ButtonBase>
        ) : (
          <>
            <ButtonBase variant="ghost" onClick={() => setPage(page - 1)}>{page === 1 ? '封面' : '上一步'}</ButtonBase>
            <ButtonBase variant="ghost" onClick={() => setPanel('ingredients')}>配料</ButtonBase>
          </>
        )}
        <ButtonBase variant="solid" onClick={() => setPage(isLast ? 0 : page + 1)}>
          {onCover ? '开始做' : isLast ? '回到菜谱' : '下一步'}
        </ButtonBase>
      </View>
      <BottomSheet open={panel !== null} title={panel === 'ingredients' ? '配料' : '菜谱资料'} dragToDismiss
        onOpenChange={(open) => { if (!open) setPanel(null); }}>
        <View className="cooking-sheet-body">
          {panel === 'ingredients' ? <CookingIngredients sections={ingredients} inSheet /> : (
            <><Sections sections={details} /><RecipeSource source={entry.source} /></>
          )}
        </View>
      </BottomSheet>
    </>
  );
}

function RecipeShare({ entry }: { entry: Entry }) {
  function copyLink() {
    const data = `${webRoot}#/package-recipe/pages/detail/index?id=${encodeURIComponent(entry.id)}`;
    void Taro.setClipboardData({ data }).catch(() => {
      void Taro.showModal({ title: '菜谱链接', content: data, showCancel: false });
    });
  }
  return <ButtonBase variant="link" onClick={copyLink}>复制菜谱链接</ButtonBase>;
}

function backToCatalog() {
  void openCatalog({});
}

function returnToPreviousPage() {
  if (Taro.getCurrentPages().length > 1) {
    void Taro.navigateBack({ delta: 1 }).catch(backToCatalog);
  } else {
    backToCatalog();
  }
}

export default function DetailPage() {
  const theme = useStudioTheme();
  const reduceMotion = useReduceMotion();
  const { params } = useRouter();
  const [contrast, setContrast] = useState(() => readLocal().preferences.cookingContrast);
  useDidShow(() => setContrast(readLocal().preferences.cookingContrast));
  const id = typeof params.id === 'string' ? params.id : '';
  const { result, retry } = useRecipeResource('entry', id);
  const entry = result.status === 'ready' ? result.data : null;
  const sharePath = `/package-recipe/pages/detail/index?id=${encodeURIComponent(id)}`;
  useShareAppMessage(() => ({ title: entry?.name ?? 'Cookmate 菜谱', path: sharePath }));
  const cookingCards = entry?.type === 'recipe' && entry.cookingCards?.steps.length ? entry.cookingCards : undefined;

  return (
    <View className={`cookmate-surface${reduceMotion ? ' cookmate-reduce-motion' : ''} journal-theme--${theme}`}>
      <View className={`detail${cookingCards ? ' detail--cards' : ''}${contrast ? ' detail--contrast' : ''}`}>
        {process.env.TARO_ENV === 'h5' && id && (entry || result.status !== 'ready') && (
          <View className="detail-back"><ButtonBase variant="ghost" onClick={returnToPreviousPage}>返回</ButtonBase></View>
        )}
        {result.status === 'ready' && result.offline ? (
          <View className="detail-offline">
            <Text ariaRole="status">离线菜谱</Text>
            <ButtonBase variant="link" onClick={retry}>重新连接</ButtonBase>
          </View>
        ) : null}
        {entry && cookingCards ? (
          <CookingCards key={entry.id} entry={entry} data={cookingCards} />
        ) : entry ? (
          <>
            <View className="detail-title" ariaRole="heading"><LinkedText text={entry.name} links={entry.titleLinks} /></View>
            {entry.type === 'recipe' ? <View className="detail-actions">
              <ButtonBase onClick={() => { void scheduleRecipe(entry); }}>安排这道菜</ButtonBase>
              <RecipeShare entry={entry} />
            </View> : null}
            <Sections sections={entry.sections} />
            {entry.type === 'recipe' && !entry.hasMethod ? (
              <View className="detail-section">
                <Text className="detail-heading" ariaRole="heading">做法</Text>
                <Text className="detail-muted">来源未公布制作方法。</Text>
              </View>
            ) : null}
            <RecipeSource source={entry.source} />
          </>
        ) : id && result.status === 'loading' ? (
          <View className="detail-empty"><Text className="detail-muted" ariaRole="status">正在打开详情…</Text></View>
        ) : result.status === 'error' ? (
          <View className="detail-empty">
            <Text className="detail-state-title" ariaRole="heading">详情暂时没加载出来</Text>
            <ButtonBase onClick={retry}>重新加载</ButtonBase>
          </View>
        ) : (
          <View className="detail-empty">
            <Text className="detail-state-title" ariaRole="heading">找不到这条详情</Text>
            <ButtonBase onClick={backToCatalog}>回到今天吃什么</ButtonBase>
          </View>
        )}
      </View>
    </View>
  );
}

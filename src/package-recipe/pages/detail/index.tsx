import { Image, ScrollView, Text, View } from '@tarojs/components';
import Taro, { useRouter } from '@tarojs/taro';
import { Fragment, useState, type ReactNode } from 'react';
import ButtonBase from '../../../components/beui/ButtonBase';
import { catalogRoute, openRecipeEntry } from '../../../features/recipes/routes';
import { useRecipeResource } from '../../../features/recipes/useRecipeResource';
import type { EntryImage, EntryLink, EntrySection } from '../../entries';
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

function backToCatalog() {
  void Taro.switchTab({ url: catalogRoute });
}

function returnToPreviousPage() {
  if (Taro.getCurrentPages().length > 1) {
    void Taro.navigateBack({ delta: 1 }).catch(backToCatalog);
  } else {
    backToCatalog();
  }
}

export default function DetailPage() {
  const { params } = useRouter();
  const id = typeof params.id === 'string' ? params.id : '';
  const { result, retry } = useRecipeResource('entry', id);
  const entry = result.status === 'ready' ? result.data : null;

  return (
    <View className="cookmate-surface">
      <View className="detail">
        {process.env.TARO_ENV === 'h5' && id && (entry || result.status !== 'ready') && (
          <View className="detail-back"><ButtonBase variant="ghost" onClick={returnToPreviousPage}>返回</ButtonBase></View>
        )}
        {entry ? (
          <>
            <View className="detail-title" ariaRole="heading"><LinkedText text={entry.name} links={entry.titleLinks} /></View>
            {entry.sections.map((section, index) => {
              const previous = entry.sections[index - 1];
              const changedAt = section.headings.findIndex((heading, level) => heading !== previous?.headings[level]);
              const headings = changedAt === -1 ? [] : section.headings.slice(changedAt);

              return (
                <View className="detail-section" key={index}>
                  {headings.map((heading, level) => (
                    <Text className={`detail-heading${changedAt + level > 0 ? ' detail-heading--nested' : ''}`} ariaRole="heading" key={level}>
                      {heading.replace(/[：:]$/, '')}
                    </Text>
                  ))}
                  <SectionBlocks section={section} />
                </View>
              );
            })}
            {entry.type === 'recipe' && !entry.hasMethod ? (
              <View className="detail-section">
                <Text className="detail-heading" ariaRole="heading">做法</Text>
                <Text className="detail-muted">来源未公布制作方法。</Text>
              </View>
            ) : null}
            <View className="detail-source">
              <Text className="detail-heading" ariaRole="heading">来源</Text>
              <Text className="detail-muted" userSelect>CookLikeHOC · {entry.source.path}</Text>
            </View>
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

const circledNumbers = '①②③④⑤⑥⑦⑧⑨⑩';
const stepMarker = /(?<=^|[：:；;\n])\s*([①②③④⑤⑥⑦⑧⑨⑩]|[（(]\d+[）)])/gu;
const stageHeading = /^[^\n。；;]{1,32}[：:]$/u;

function numberedSteps(text) {
  const markers = [...text.matchAll(stepMarker)];
  if (markers.length < 2) return;
  if (!markers.every(([, marker], index) => {
    return (marker.length === 1 ? circledNumbers.indexOf(marker) + 1 : Number(marker.slice(1, -1))) === index + 1;
  })) return;

  const stage = text.slice(0, markers[0].index).trim();
  if (stage && !stageHeading.test(stage)) return;
  const parts = markers.map(([match, marker], index) =>
    text.slice(markers[index].index + match.length - marker.length, markers[index + 1]?.index).trim());
  return { stage, parts };
}

export function recipeSteps(recipe) {
  return recipe.sections.filter(({ kind }) => kind === 'method').flatMap(({ blocks, headings = [] }) => {
    const sectionHeading = headings.filter((heading) => !/^步骤[：:]?$/u.test(heading)).join(' · ');
    let pendingHeading = '';
    return blocks.flatMap((block) => {
      if (block.type !== 'list') return [];
      let stage = pendingHeading;
      pendingHeading = '';
      return block.items.flatMap(({ text, links }) => {
        if (!text.trim()) return [];
        if (stageHeading.test(text.trim())) {
          stage = pendingHeading = text.trim();
          return [];
        }
        pendingHeading = '';
        const numbered = numberedSteps(text);
        const innerHeading = numbered?.stage || stage;
        const label = [sectionHeading, innerHeading].filter(Boolean).join(' · ');
        if (!numbered) return [{ text, links, ...(label ? { stage: label } : {}) }];
        return numbered.parts.map((part) => ({
          text: part,
          ...(links ? { links: links.filter(({ label: linkLabel }) => part.includes(linkLabel)) } : {}),
          ...(label ? { stage: label } : {}),
        }));
      });
    });
  });
}

export function matchesStepManifest(steps, references) {
  return steps.length > 0 && steps.length === references?.length && steps.every(({ text, stage }, index) =>
    text === references[index].text && stage === references[index].stage);
}

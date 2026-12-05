import cookScene from '../../assets/today/cook.jpg';
import movieScene from '../../assets/today/movie.jpg';
import photoScene from '../../assets/today/photo.jpg';
import smallStoryScene from '../../assets/today/small-story.jpg';
import songScene from '../../assets/today/song.jpg';
import teaScene from '../../assets/today/tea.jpg';
import thankYouScene from '../../assets/today/thank-you.jpg';
import walkPhoto from '../../assets/walk.jpg';
import type { activities } from './activities';

export const activityScenes: Record<(typeof activities)[number]['id'], string> = {
  'small-story': smallStoryScene,
  song: songScene,
  walk: walkPhoto,
  movie: movieScene,
  cook: cookScene,
  photo: photoScene,
  tea: teaScene,
  'thank-you': thankYouScene,
};

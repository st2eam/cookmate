import { Image } from '@tarojs/components';
import toolsKitchen from '../../assets/icons/tools-kitchen-2.png';
import checklist from '../../assets/icons/checklist.png';
import spray from '../../assets/icons/spray.png';
import gift from '../../assets/icons/gift.png';
import ticket from '../../assets/icons/ticket.png';
import archive from '../../assets/icons/archive.png';
import chevronRight from '../../assets/icons/chevron-right.png';
import chevronRightInverse from '../../assets/icons/chevron-right-inverse.png';
import chevronLeft from '../../assets/icons/chevron-left.png';
import chevronDown from '../../assets/icons/chevron-down.png';
import chevronUp from '../../assets/icons/chevron-up.png';
import search from '../../assets/icons/search.png';
import check from '../../assets/icons/check.png';
import checkInverse from '../../assets/icons/check-inverse.png';
import plusInverse from '../../assets/icons/plus-inverse.png';
import chefHat from '../../assets/icons/chef-hat.png';
import './beui.css';

const images = {
  'tools-kitchen-2': toolsKitchen,
  checklist,
  spray,
  gift,
  ticket,
  archive,
  'chevron-right': chevronRight,
  'chevron-right-inverse': chevronRightInverse,
  'chevron-left': chevronLeft,
  'chevron-down': chevronDown,
  'chevron-up': chevronUp,
  search,
  check,
  'check-inverse': checkInverse,
  'plus-inverse': plusInverse,
  'chef-hat': chefHat,
};

export type IconName = keyof typeof images;

export default function Icon({ name, size, className }: { name: IconName; size?: number; className?: string }) {
  return <Image src={images[name]} className={className ? `beui-icon ${className}` : 'beui-icon'}
    style={size ? { width: `${size}px`, height: `${size}px` } : undefined} mode="aspectFit" ariaHidden />;
}

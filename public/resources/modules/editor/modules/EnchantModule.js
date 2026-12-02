import { getAll, ImageType } from '../../imageBank.js';
import Module from './ImageModule.js';

export default class EnchantModule extends Module {
  getImages() {
    const images = Object.entries(getAll(ImageType.Enchant));
    return [{
      label: 'Your Enchants',
      items: images.filter(([, item]) => typeof item !== 'string').map(([key]) => key),
    }, {
      label: 'Vanilla',
      items: images.filter(([, item]) => typeof item === 'string').map(([key]) => key),
    }];
  }
}

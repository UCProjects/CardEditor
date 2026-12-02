import { getAll, ImageType } from '../../imageBank.js';
import Module from './ImageModule.js';

export default class EnchantModule extends Module {
  getImages() {
    return [{
      label: 'Your Enchants',
      items: Object.keys(getAll(ImageType.Enchant)),
    }];
  }
}

import type { SymbolViewProps } from 'expo-symbols';

import type { ChannelIcon, ProductIcon } from '@/lib/api/types';

type Name = Exclude<SymbolViewProps['name'], string>;

/** Icône multi‑plateforme : SF Symbol (iOS) + nom Material (Android et web). */
export const sym = (ios: string, material: string) => ({ ios, android: material, web: material }) as unknown as Name;

export const PRODUCT_ICONS: Record<ProductIcon, Name> = {
  drink: sym('cup.and.saucer.fill', 'local_drink'),
  jam: sym('shippingbox.fill', 'inventory_2'),
  dried: sym('sun.max.fill', 'grain'),
  powder: sym('sparkles', 'science'),
  syrup: sym('drop.fill', 'water_drop'),
  puree: sym('fork.knife', 'restaurant'),
  flower: sym('leaf.fill', 'eco'),
  oil: sym('drop.circle.fill', 'opacity'),
  fermented: sym('hourglass', 'hourglass_bottom'),
  other: sym('shippingbox.fill', 'inventory_2'),
};

export const CHANNEL_ICONS: Record<ChannelIcon, Name> = {
  handshake: sym('hand.raised.fill', 'handshake'),
  store: sym('storefront.fill', 'store'),
  cart: sym('cart.fill', 'shopping_cart'),
  restaurant: sym('fork.knife', 'restaurant'),
  globe: sym('globe', 'language'),
  basket: sym('basket.fill', 'shopping_basket'),
  star: sym('star.fill', 'star'),
};

export const ICON = {
  back: sym('chevron.left', 'arrow_back'),
  chevronRight: sym('chevron.right', 'chevron_right'),
  chevronUp: sym('chevron.up', 'expand_less'),
  chevronDown: sym('chevron.down', 'expand_more'),
  check: sym('checkmark', 'check'),
  lock: sym('lock.fill', 'lock'),
  unlock: sym('lock.open.fill', 'lock_open'),
  person: sym('person.fill', 'person'),
  doc: sym('doc.text.fill', 'description'),
  download: sym('arrow.down.circle', 'download'),
  heart: sym('heart', 'favorite_border'),
  heartFill: sym('heart.fill', 'favorite'),
  trash: sym('trash', 'delete'),
  plus: sym('plus', 'add'),
  eye: sym('eye.fill', 'visibility'),
  eyeOff: sym('eye.slash.fill', 'visibility_off'),
  coin: sym('creditcard.fill', 'toll'),
  bell: sym('bell.fill', 'notifications'),
  help: sym('questionmark.circle.fill', 'help'),
  info: sym('info.circle.fill', 'info'),
  logout: sym('rectangle.portrait.and.arrow.right', 'logout'),
  history: sym('clock.arrow.circlepath', 'history'),
  chart: sym('chart.bar.fill', 'bar_chart'),
  camera: sym('camera.fill', 'photo_camera'),
  gallery: sym('photo.on.rectangle', 'photo_library'),
  tip: sym('lightbulb.fill', 'lightbulb'),
  warning: sym('exclamationmark.triangle.fill', 'warning'),
  wifiOff: sym('wifi.slash', 'wifi_off'),
  bag: sym('shippingbox.fill', 'inventory_2'),
  image: sym('photo', 'image'),
  book: sym('book.fill', 'menu_book'),
  clock: sym('clock.fill', 'schedule'),
  shield: sym('lock.shield.fill', 'security'),
  tray: sym('tray', 'inbox'),
};
